import { Injectable, Optional } from '@nestjs/common';
import { IncomeStatus, PaymentStatus } from '@prisma/client';

import { BalanceService } from '../balance/balance.service';
import { PrismaService } from '../prisma/prisma.service';
import { PlanService, isPeriodAllowedForFree } from '../plan/plan.service';
import { QueryDashboardDto } from './dto/query-dashboard.dto';

/**
 * Divisão proporcional de pagamentos por membro do workspace (RN-08 / RN-09).
 * Valores em CENTAVOS (Int) — RN-04 / §8.2.
 */
export interface MemberBreakdown {
  userId: string;
  name: string;
  initials: string;
  avatarColor: string;
  totalPaid: number;
}

/**
 * Resumo de item que gerou pagamento de juros/multa no mês.
 * Valores em CENTAVOS (Int) — RN-04 / §8.2.
 */
export interface InterestItemSummary {
  title: string;
  interestAmount: number;
  paidAmount: number;
}

/**
 * Resumo mensal do painel gerencial (cards + divisão por membro + radar de juros/descontos).
 * Valores em CENTAVOS (Int) — RN-04 / §8.2.
 */
export interface DashboardSummary {
  totalPaidMonth: number;
  totalPendingMonth: number;
  totalReceivedIncomeMonth: number;
  totalPendingIncomeMonth: number;
  currentRealBalance: number;
  projectedEndOfMonthBalance: number;
  totalInterestMonth: number;
  interestCount: number;
  interestItems: InterestItemSummary[];
  totalDiscountMonth: number;
  discountCount: number;
  overdueCount: number;
  totalOverdueMonth: number;
  memberBreakdown: MemberBreakdown[];
}

/**
 * Distribuição de gastos por categoria (gráfico de Rosca — RN-09).
 * Valores em CENTAVOS (Int) — RN-04 / §8.2.
 *
 * `percentage` é um número fracionário (0-100) usado EXCLUSIVAMENTE para
 * exibição no gráfico — NÃO representa valor monetário, portanto não viola
 * a regra de inteiros em centavos (§8.2).
 */
export interface CategoryDistribution {
  categoryId: string;
  name: string;
  color: string;
  totalAmount: number;
  percentage: number;
}

/**
 * DashboardService — Agregações do painel gerencial.
 * ARCHITECTURE §3.2 — MÓDULO DASHBOARD — TAREFAS 28, 29.
 *
 * Isolamento multi-tenant (RN-01 / §8.3): TODAS as queries filtram por
 * `familyAccountId`, derivado exclusivamente do JWT pelo FamilyScopeInterceptor.
 *
 * RN-09: o painel contempla EXCLUSIVAMENTE saídas (despesas). Não há receitas.
 * RN-04 / §8.2: todos os valores são inteiros em CENTAVOS.
 * RN-11 / §8.7: PaymentItems de despesas soft-deleted são ignorados.
 */
@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly planService?: PlanService,
    @Optional() private readonly balanceService?: BalanceService,
  ) {}

  /**
   * Resumo do mês: total pago, total a pagar, radar de juros/economia e divisão proporcional por membro
   * (RN-09 — TAREFA 28).
   */
  async getSummary(
    familyAccountId: string,
    query: QueryDashboardDto,
  ): Promise<DashboardSummary> {
    if (this.planService) {
      await this.planService.assertMonthAccess(
        familyAccountId,
        query.month,
        query.year,
      );
    }

    const { month, year } = this.resolveReferencePeriod(query);
    const monthStart = new Date(Date.UTC(year, month - 1, 1));
    const monthEnd = new Date(Date.UTC(year, month, 0));

    const [paidItems, pendingItems, members] = await this.prisma.$transaction([
      // Itens quitados cujo pagamento ocorreu no mês de referência.
      this.prisma.paymentItem.findMany({
        where: {
          status: PaymentStatus.PAID,
          paidAt: { gte: monthStart, lte: this.endOfDay(monthEnd) },
          expense: { familyAccountId },
        },
        select: {
          expectedAmount: true,
          paidAmount: true,
          paidById: true,
          notes: true,
          expense: { select: { title: true } },
        },
      }),
      // Itens pendentes com vencimento dentro do mês de referência.
      this.prisma.paymentItem.findMany({
        where: {
          status: PaymentStatus.PENDING,
          dueDate: { gte: monthStart, lte: monthEnd },
          expense: { familyAccountId, deletedAt: null },
        },
        select: { expectedAmount: true, dueDate: true },
      }),
      // Membros do workspace para compor a divisão por membro.
      this.prisma.user.findMany({
        where: { familyAccountId },
        select: {
          id: true,
          name: true,
          initials: true,
          avatarColor: true,
        },
        orderBy: { name: 'asc' },
      }),
    ]);

    const totalPaidMonth = paidItems.reduce(
      (sum, item) => sum + (item.paidAmount ?? 0),
      0,
    );

    const totalPendingMonth = pendingItems.reduce(
      (sum, item) => sum + item.expectedAmount,
      0,
    );

    let totalInterestMonth = 0;
    let interestCount = 0;
    const interestItems: InterestItemSummary[] = [];

    let totalDiscountMonth = 0;
    let discountCount = 0;

    const paidByMember = new Map<string, number>();
    for (const item of paidItems) {
      const expected = item.expectedAmount ?? 0;
      const paid = item.paidAmount ?? expected;
      const isReadjustment = Boolean(item.notes?.startsWith('[Reajuste:'));

      if (paid > expected && !isReadjustment) {
        const interest = paid - expected;
        totalInterestMonth += interest;
        interestCount += 1;
        if (interestItems.length < 5) {
          interestItems.push({
            title: item.expense?.title ?? 'Despesa',
            interestAmount: interest,
            paidAmount: paid,
          });
        }
      } else if (paid < expected) {
        totalDiscountMonth += expected - paid;
        discountCount += 1;
      }

      if (!item.paidById) {
        continue;
      }
      paidByMember.set(
        item.paidById,
        (paidByMember.get(item.paidById) ?? 0) + (item.paidAmount ?? 0),
      );
    }

    const now = new Date();
    const todayUtc = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
    let overdueCount = 0;
    let totalOverdueMonth = 0;

    for (const pending of pendingItems) {
      if (pending.dueDate && pending.dueDate.getTime() < todayUtc.getTime()) {
        overdueCount += 1;
        totalOverdueMonth += pending.expectedAmount;
      }
    }

    const memberBreakdown: MemberBreakdown[] = members.map((member) => ({
      userId: member.id,
      name: member.name,
      initials: member.initials,
      avatarColor: member.avatarColor,
      totalPaid: paidByMember.get(member.id) ?? 0,
    }));

    const balanceSnapshot = this.balanceService
      ? await this.balanceService.computeMonthSnapshot(
          familyAccountId,
          year,
          month,
        )
      : null;

    return {
      totalPaidMonth,
      totalPendingMonth,
      totalReceivedIncomeMonth: balanceSnapshot?.totalReceivedMonth ?? 0,
      totalPendingIncomeMonth: balanceSnapshot?.totalPendingIncomeMonth ?? 0,
      currentRealBalance: balanceSnapshot?.currentRealBalance ?? 0,
      projectedEndOfMonthBalance:
        balanceSnapshot?.projectedEndOfMonthBalance ?? 0,
      totalInterestMonth,
      interestCount,
      interestItems,
      totalDiscountMonth,
      discountCount,
      overdueCount,
      totalOverdueMonth,
      memberBreakdown,
    };
  }

  /**
   * Distribuição percentual de gastos por categoria no mês de referência
   * (gráfico de Rosca — RN-09 — TAREFA 29).
   *
   * Considera EXCLUSIVAMENTE saídas: soma o valor efetivo (paidAmount para PAID,
   * expectedAmount para PENDING) de todos os PaymentItems cujo vencimento cai
   * no mês de referência, agrupados pela categoria da despesa.
   */
  async getCategoryDistribution(
    familyAccountId: string,
    query: QueryDashboardDto,
  ): Promise<CategoryDistribution[]> {
    if (this.planService) {
      await this.planService.assertMonthAccess(
        familyAccountId,
        query.month,
        query.year,
      );
    }

    const { month, year } = this.resolveReferencePeriod(query);
    const monthStart = new Date(Date.UTC(year, month - 1, 1));
    const monthEnd = new Date(Date.UTC(year, month, 0));

    const items = await this.prisma.paymentItem.findMany({
      where: {
        dueDate: { gte: monthStart, lte: monthEnd },
        status: { in: [PaymentStatus.PENDING, PaymentStatus.PAID] },
        expense: { familyAccountId },
        OR: [
          { expense: { deletedAt: null } },
          { status: PaymentStatus.PAID },
        ],
      },
      select: {
        status: true,
        expectedAmount: true,
        paidAmount: true,
        expense: {
          select: {
            category: {
              select: { id: true, name: true, color: true },
            },
          },
        },
      },
    });

    // Agrega os valores (em centavos) por categoria.
    const totalsByCategory = new Map<
      string,
      { name: string; color: string; totalAmount: number }
    >();

    for (const item of items) {
      const category = item.expense.category;
      const itemAmount =
        item.status === PaymentStatus.PAID
          ? (item.paidAmount ?? item.expectedAmount)
          : item.expectedAmount;

      const current = totalsByCategory.get(category.id);
      if (current) {
        current.totalAmount += itemAmount;
      } else {
        totalsByCategory.set(category.id, {
          name: category.name,
          color: category.color,
          totalAmount: itemAmount,
        });
      }
    }

    const grandTotal = Array.from(totalsByCategory.values()).reduce(
      (sum, entry) => sum + entry.totalAmount,
      0,
    );

    const distribution: CategoryDistribution[] = Array.from(
      totalsByCategory.entries(),
    ).map(([categoryId, entry]) => ({
      categoryId,
      name: entry.name,
      color: entry.color,
      totalAmount: entry.totalAmount,
      percentage:
        grandTotal > 0
          ? this.roundPercentage((entry.totalAmount / grandTotal) * 100)
          : 0,
    }));

    // Ordena da maior para a menor participação (mais relevante primeiro).
    distribution.sort((a, b) => b.totalAmount - a.totalAmount);

    return distribution;
  }

  /**
   * Evolução mensal de gastos ao longo de 12 meses.
   * Usado para popular o gráfico de barras.
   */
  async getMonthlyEvolution(
    familyAccountId: string,
    query: QueryDashboardDto,
  ): Promise<
    {
      month: number;
      totalPaid: number;
      totalPending: number;
      totalIncome: number;
    }[]
  > {
    const { year } = this.resolveReferencePeriod(query);
    const hasPremium = this.planService
      ? await this.planService.hasPremiumAccess(familyAccountId)
      : true;
    const now = new Date();
    const yearStart = new Date(Date.UTC(year, 0, 1));
    const yearEnd = new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999));

    const [items, incomeItems] = await Promise.all([
      this.prisma.paymentItem.findMany({
        where: {
          dueDate: { gte: yearStart, lte: yearEnd },
          status: { in: [PaymentStatus.PENDING, PaymentStatus.PAID] },
          expense: { familyAccountId },
          OR: [
            { expense: { deletedAt: null } },
            { status: PaymentStatus.PAID },
          ],
        },
        select: {
          status: true,
          dueDate: true,
          expectedAmount: true,
          paidAmount: true,
        },
      }),
      this.prisma.incomeItem.findMany({
        where: {
          dueDate: { gte: yearStart, lte: yearEnd },
          status: { in: [IncomeStatus.PENDING, IncomeStatus.RECEIVED] },
          income: { familyAccountId },
          OR: [
            { income: { deletedAt: null } },
            { status: IncomeStatus.RECEIVED },
          ],
        },
        select: {
          status: true,
          dueDate: true,
          expectedAmount: true,
          receivedAmount: true,
        },
      }),
    ]);

    const evolution = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      totalPaid: 0,
      totalPending: 0,
      totalIncome: 0,
    }));

    for (const item of items) {
      const itemMonth = item.dueDate.getUTCMonth(); // 0-11
      if (!hasPremium && !isPeriodAllowedForFree({ month: itemMonth + 1, year }, now)) {
        continue;
      }
      if (item.status === 'PAID') {
        evolution[itemMonth].totalPaid += item.paidAmount ?? 0;
      } else {
        evolution[itemMonth].totalPending += item.expectedAmount;
      }
    }

    for (const inc of incomeItems) {
      const itemMonth = inc.dueDate.getUTCMonth();
      if (!hasPremium && !isPeriodAllowedForFree({ month: itemMonth + 1, year }, now)) {
        continue;
      }
      evolution[itemMonth].totalIncome +=
        inc.status === IncomeStatus.RECEIVED
          ? (inc.receivedAmount ?? inc.expectedAmount)
          : inc.expectedAmount;
    }

    return evolution;
  }

  /**
   * Resolve o período de referência (mês/ano).
   * Padrão: mês e ano correntes quando não informados na query.
   */
  private resolveReferencePeriod(query: QueryDashboardDto): {
    month: number;
    year: number;
  } {
    const now = new Date();
    return {
      month: query.month ?? now.getUTCMonth() + 1,
      year: query.year ?? now.getUTCFullYear(),
    };
  }

  /**
   * Retorna o último instante do dia (23:59:59.999 UTC) para incluir todo o
   * dia de `paidAt` no intervalo do mês.
   */
  private endOfDay(date: Date): Date {
    return new Date(
      Date.UTC(
        date.getUTCFullYear(),
        date.getUTCMonth(),
        date.getUTCDate(),
        23,
        59,
        59,
        999,
      ),
    );
  }

  /**
   * Arredonda um percentual para 2 casas decimais.
   * Usado apenas para exibição — não representa valor monetário (§8.2).
   */
  private roundPercentage(value: number): number {
    return Math.round(value * 100) / 100;
  }
}
