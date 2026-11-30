import {
  BadRequestException,
  Injectable,
  Optional,
} from '@nestjs/common';
import {
  IncomeStatus,
  PaymentStatus,
  Role,
  RolloverAction,
} from '@prisma/client';

import { PLAN_TIMEZONE } from '../plan/plan.constants';
import { currentPeriodInTimezone, PlanService } from '../plan/plan.service';
import { PrismaService } from '../prisma/prisma.service';
import { AdjustBalanceDto } from './dto/adjust-balance.dto';
import { ConfirmRolloverDto } from './dto/confirm-rollover.dto';
import { QueryBalanceDto } from './dto/query-balance.dto';
import { QueryHorizonDto } from './dto/query-horizon.dto';

export interface BalanceAdjustmentInfo {
  id: string;
  previousBalance: number;
  newBalance: number;
  deltaAmount: number;
  notes: string | null;
  createdAt: string;
  adjustedBy: {
    id: string;
    name: string;
    initials: string;
    avatarColor: string;
  };
}

export interface BalanceSummary {
  year: number;
  month: number;
  openingBalance: number;
  totalReceivedMonth: number;
  totalPendingIncomeMonth: number;
  totalPaidMonth: number;
  totalPendingExpenseMonth: number;
  totalAdjustmentsMonth: number;
  currentRealBalance: number;
  projectedEndOfMonthBalance: number;
  needsRolloverConfirmation: boolean;
  previousPeriod: { month: number; year: number } | null;
  previousMonthClosingBalance: number;
  lastAdjustment: BalanceAdjustmentInfo | null;
}

export interface HorizonDayCell {
  day: number;
  date: string;
  dayIncome: number;
  dayExpense: number;
  projectedBalance: number;
  isNegative: boolean;
  isPast: boolean;
  isToday: boolean;
}

export interface HorizonMonthColumn {
  year: number;
  month: number;
  days: HorizonDayCell[];
}

export interface BalanceHorizonResponse {
  startingBalance: number;
  generatedAt: string;
  firstNegativeDate: string | null;
  lowestProjectedBalance: number;
  months: HorizonMonthColumn[];
}

interface MonthSnapshot {
  openingBalance: number;
  totalReceivedMonth: number;
  totalPendingIncomeMonth: number;
  totalPaidMonth: number;
  totalPendingExpenseMonth: number;
  totalAdjustmentsMonth: number;
  currentRealBalance: number;
  projectedEndOfMonthBalance: number;
  rolloverConfirmedAt: Date | null;
  lastAdjustment: BalanceAdjustmentInfo | null;
}

/**
 * BalanceService — Motor determinístico de Saldo Real, Ajuste Auditável,
 * Fechamento de Virada de Mês e Horizonte de Saldos dia a dia.
 *
 * Isolamento multi-tenant (RN-01 / §8.3): TODAS as queries filtram por `familyAccountId`.
 * RN-04 / §8.2: todos os valores monetários são inteiros em CENTAVOS.
 */
@Injectable()
export class BalanceService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly planService?: PlanService,
  ) {}

  /**
   * Retorna o resumo financeiro consolidado do mês e o sinalizador de virada de mês.
   */
  async getSummary(
    familyAccountId: string,
    query: QueryBalanceDto,
  ): Promise<BalanceSummary> {
    if (this.planService) {
      await this.planService.assertMonthAccess(
        familyAccountId,
        query.month,
        query.year,
      );
    }

    const now = new Date();
    const current = currentPeriodInTimezone(now);
    const year = query.year ?? current.year;
    const month = query.month ?? current.month;

    const snapshot = await this.computeMonthSnapshot(
      familyAccountId,
      year,
      month,
    );

    let needsRolloverConfirmation = false;
    let previousPeriod: { month: number; year: number } | null = null;
    let previousMonthClosingBalance = 0;

    const isCurrentMonth = year === current.year && month === current.month;
    if (isCurrentMonth && !snapshot.rolloverConfirmedAt) {
      const prev = this.getPreviousPeriod(year, month);
      const prevSnapshot = await this.computeMonthSnapshot(
        familyAccountId,
        prev.year,
        prev.month,
      );

      if (prevSnapshot.currentRealBalance !== 0) {
        needsRolloverConfirmation = true;
        previousPeriod = prev;
        previousMonthClosingBalance = prevSnapshot.currentRealBalance;
      }
    }

    return {
      year,
      month,
      openingBalance: snapshot.openingBalance,
      totalReceivedMonth: snapshot.totalReceivedMonth,
      totalPendingIncomeMonth: snapshot.totalPendingIncomeMonth,
      totalPaidMonth: snapshot.totalPaidMonth,
      totalPendingExpenseMonth: snapshot.totalPendingExpenseMonth,
      totalAdjustmentsMonth: snapshot.totalAdjustmentsMonth,
      currentRealBalance: snapshot.currentRealBalance,
      projectedEndOfMonthBalance: snapshot.projectedEndOfMonthBalance,
      needsRolloverConfirmation,
      previousPeriod,
      previousMonthClosingBalance,
      lastAdjustment: snapshot.lastAdjustment,
    };
  }

  /**
   * Ajuste manual livre do saldo real do mês, gravando auditoria de qual membro alterou.
   * Qualquer membro no Premium/Trial pode ajustar; no Free, apenas o ADMIN.
   */
  async adjustBalance(
    familyAccountId: string,
    userId: string,
    userRole: Role,
    dto: AdjustBalanceDto,
  ): Promise<BalanceSummary> {
    if (this.planService) {
      await this.planService.assertMemberCanWrite(familyAccountId, userRole);
    }

    const current = currentPeriodInTimezone(new Date());
    const year = dto.year ?? current.year;
    const month = dto.month ?? current.month;

    const snapshot = await this.computeMonthSnapshot(
      familyAccountId,
      year,
      month,
    );
    const previousBalance = snapshot.currentRealBalance;
    const deltaAmount = dto.newBalance - previousBalance;

    await this.prisma.balanceAdjustment.create({
      data: {
        familyAccountId,
        year,
        month,
        previousBalance,
        newBalance: dto.newBalance,
        deltaAmount,
        notes: dto.notes?.trim() ?? null,
        createdById: userId,
      },
    });

    return this.getSummary(familyAccountId, { year, month });
  }

  /**
   * Confirma o fechamento na virada do mês (manter saldo anterior, ajustar ou zerar).
   */
  async confirmRollover(
    familyAccountId: string,
    userId: string,
    userRole: Role,
    dto: ConfirmRolloverDto,
  ): Promise<BalanceSummary> {
    if (this.planService) {
      await this.planService.assertMemberCanWrite(familyAccountId, userRole);
    }

    const current = currentPeriodInTimezone(new Date());
    const year = dto.year ?? current.year;
    const month = dto.month ?? current.month;

    let openingBalance = 0;

    if (dto.action === RolloverAction.CARRY_OVER) {
      const prev = this.getPreviousPeriod(year, month);
      const prevSnapshot = await this.computeMonthSnapshot(
        familyAccountId,
        prev.year,
        prev.month,
      );
      openingBalance = prevSnapshot.currentRealBalance;
    } else if (dto.action === RolloverAction.ADJUST) {
      if (dto.customBalance === undefined) {
        throw new BadRequestException(
          'customBalance é obrigatório quando a ação for ADJUST.',
        );
      }
      openingBalance = dto.customBalance;
    } else if (dto.action === RolloverAction.RESET) {
      openingBalance = 0;
    }

    await this.prisma.monthlyBalanceConfig.upsert({
      where: {
        familyAccountId_year_month: { familyAccountId, year, month },
      },
      update: {
        openingBalance,
        rolloverAction: dto.action,
        rolloverConfirmedAt: new Date(),
        rolloverConfirmedById: userId,
      },
      create: {
        familyAccountId,
        year,
        month,
        openingBalance,
        rolloverAction: dto.action,
        rolloverConfirmedAt: new Date(),
        rolloverConfirmedById: userId,
      },
    });

    return this.getSummary(familyAccountId, { year, month });
  }

  /**
   * Horizonte de Saldos dia a dia pelos próximos N meses (exclusivo Premium).
   */
  async getHorizon(
    familyAccountId: string,
    query: QueryHorizonDto,
  ): Promise<BalanceHorizonResponse> {
    const monthsCount = query.months ?? 3;
    const now = new Date();
    const current = currentPeriodInTimezone(now);
    const todayUtc = this.todayInTimezone(now);
    const todayKey = this.formatDateKey(todayUtc);

    const currentSnapshot = await this.computeMonthSnapshot(
      familyAccountId,
      current.year,
      current.month,
    );
    const startingBalance = currentSnapshot.currentRealBalance;

    const endMonthDate = new Date(
      Date.UTC(current.year, current.month - 1 + monthsCount, 0),
    );

    const [pendingIncomes, pendingExpenses] = await this.prisma.$transaction([
      this.prisma.incomeItem.findMany({
        where: {
          status: IncomeStatus.PENDING,
          dueDate: { lte: endMonthDate },
          income: { familyAccountId, deletedAt: null },
        },
        select: { dueDate: true, expectedAmount: true },
      }),
      this.prisma.paymentItem.findMany({
        where: {
          status: PaymentStatus.PENDING,
          dueDate: { lte: endMonthDate },
          expense: { familyAccountId, deletedAt: null },
        },
        select: { dueDate: true, expectedAmount: true },
      }),
    ]);

    const incomeByDate = new Map<string, number>();
    for (const item of pendingIncomes) {
      const normalized = this.normalizeDateOnly(item.dueDate);
      const effectiveKey =
        normalized.getTime() < todayUtc.getTime()
          ? todayKey
          : this.formatDateKey(normalized);
      incomeByDate.set(
        effectiveKey,
        (incomeByDate.get(effectiveKey) ?? 0) + item.expectedAmount,
      );
    }

    const expenseByDate = new Map<string, number>();
    for (const item of pendingExpenses) {
      const normalized = this.normalizeDateOnly(item.dueDate);
      const effectiveKey =
        normalized.getTime() < todayUtc.getTime()
          ? todayKey
          : this.formatDateKey(normalized);
      expenseByDate.set(
        effectiveKey,
        (expenseByDate.get(effectiveKey) ?? 0) + item.expectedAmount,
      );
    }

    let runningBalance = startingBalance;
    let firstNegativeDate: string | null = null;
    let lowestProjectedBalance = startingBalance;
    const months: HorizonMonthColumn[] = [];

    for (let offset = 0; offset < monthsCount; offset += 1) {
      const refDate = new Date(
        Date.UTC(current.year, current.month - 1 + offset, 1),
      );
      const colYear = refDate.getUTCFullYear();
      const colMonth = refDate.getUTCMonth() + 1;
      const daysInMonth = new Date(Date.UTC(colYear, colMonth, 0)).getUTCDate();
      const days: HorizonDayCell[] = [];

      for (let day = 1; day <= daysInMonth; day += 1) {
        const cellDate = new Date(Date.UTC(colYear, colMonth - 1, day));
        const dateKey = this.formatDateKey(cellDate);
        const isPast = cellDate.getTime() < todayUtc.getTime();
        const isToday = cellDate.getTime() === todayUtc.getTime();

        if (isPast) {
          days.push({
            day,
            date: dateKey,
            dayIncome: 0,
            dayExpense: 0,
            projectedBalance: startingBalance,
            isNegative: false,
            isPast: true,
            isToday: false,
          });
          continue;
        }

        const dayIncome = incomeByDate.get(dateKey) ?? 0;
        const dayExpense = expenseByDate.get(dateKey) ?? 0;
        runningBalance = runningBalance + dayIncome - dayExpense;
        const isNegative = runningBalance < 0;

        if (isNegative && firstNegativeDate === null) {
          firstNegativeDate = dateKey;
        }
        if (runningBalance < lowestProjectedBalance) {
          lowestProjectedBalance = runningBalance;
        }

        days.push({
          day,
          date: dateKey,
          dayIncome,
          dayExpense,
          projectedBalance: runningBalance,
          isNegative,
          isPast: false,
          isToday,
        });
      }

      months.push({ year: colYear, month: colMonth, days });
    }

    return {
      startingBalance,
      generatedAt: now.toISOString(),
      firstNegativeDate,
      lowestProjectedBalance,
      months,
    };
  }

  /**
   * Calcula o snapshot determinístico do saldo real e previsto de um mês.
   */
  async computeMonthSnapshot(
    familyAccountId: string,
    year: number,
    month: number,
  ): Promise<MonthSnapshot> {
    const monthStart = new Date(Date.UTC(year, month - 1, 1));
    const monthEnd = new Date(Date.UTC(year, month, 0));
    const monthEndInstant = this.endOfDay(monthEnd);

    const [
      config,
      receivedIncomes,
      pendingIncomes,
      paidExpenses,
      pendingExpenses,
      adjustments,
    ] = await this.prisma.$transaction([
      this.prisma.monthlyBalanceConfig.findUnique({
        where: {
          familyAccountId_year_month: { familyAccountId, year, month },
        },
      }),
      this.prisma.incomeItem.findMany({
        where: {
          status: IncomeStatus.RECEIVED,
          receivedAt: { gte: monthStart, lte: monthEndInstant },
          income: { familyAccountId },
        },
        select: { expectedAmount: true, receivedAmount: true },
      }),
      this.prisma.incomeItem.findMany({
        where: {
          status: IncomeStatus.PENDING,
          dueDate: { gte: monthStart, lte: monthEnd },
          income: { familyAccountId, deletedAt: null },
        },
        select: { expectedAmount: true },
      }),
      this.prisma.paymentItem.findMany({
        where: {
          status: PaymentStatus.PAID,
          paidAt: { gte: monthStart, lte: monthEndInstant },
          expense: { familyAccountId },
        },
        select: { expectedAmount: true, paidAmount: true },
      }),
      this.prisma.paymentItem.findMany({
        where: {
          status: PaymentStatus.PENDING,
          dueDate: { gte: monthStart, lte: monthEnd },
          expense: { familyAccountId, deletedAt: null },
        },
        select: { expectedAmount: true },
      }),
      this.prisma.balanceAdjustment.findMany({
        where: { familyAccountId, year, month },
        include: {
          createdBy: {
            select: { id: true, name: true, initials: true, avatarColor: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const openingBalance = config?.openingBalance ?? 0;
    const totalReceivedMonth = receivedIncomes.reduce(
      (sum, item) => sum + (item.receivedAmount ?? item.expectedAmount),
      0,
    );
    const totalPendingIncomeMonth = pendingIncomes.reduce(
      (sum, item) => sum + item.expectedAmount,
      0,
    );
    const totalPaidMonth = paidExpenses.reduce(
      (sum, item) => sum + (item.paidAmount ?? item.expectedAmount),
      0,
    );
    const totalPendingExpenseMonth = pendingExpenses.reduce(
      (sum, item) => sum + item.expectedAmount,
      0,
    );
    const totalAdjustmentsMonth = adjustments.reduce(
      (sum, adj) => sum + adj.deltaAmount,
      0,
    );

    const currentRealBalance =
      openingBalance +
      totalReceivedMonth -
      totalPaidMonth +
      totalAdjustmentsMonth;

    const projectedEndOfMonthBalance =
      currentRealBalance + totalPendingIncomeMonth - totalPendingExpenseMonth;

    const latest = adjustments[0];
    const lastAdjustment: BalanceAdjustmentInfo | null = latest
      ? {
          id: latest.id,
          previousBalance: latest.previousBalance,
          newBalance: latest.newBalance,
          deltaAmount: latest.deltaAmount,
          notes: latest.notes,
          createdAt: latest.createdAt.toISOString(),
          adjustedBy: latest.createdBy,
        }
      : null;

    return {
      openingBalance,
      totalReceivedMonth,
      totalPendingIncomeMonth,
      totalPaidMonth,
      totalPendingExpenseMonth,
      totalAdjustmentsMonth,
      currentRealBalance,
      projectedEndOfMonthBalance,
      rolloverConfirmedAt: config?.rolloverConfirmedAt ?? null,
      lastAdjustment,
    };
  }

  private getPreviousPeriod(
    year: number,
    month: number,
  ): { year: number; month: number } {
    if (month === 1) {
      return { year: year - 1, month: 12 };
    }
    return { year, month: month - 1 };
  }

  private todayInTimezone(now: Date): Date {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: PLAN_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);

    const year = Number(
      parts.find((p) => p.type === 'year')?.value ?? now.getUTCFullYear(),
    );
    const month = Number(
      parts.find((p) => p.type === 'month')?.value ?? now.getUTCMonth() + 1,
    );
    const day = Number(
      parts.find((p) => p.type === 'day')?.value ?? now.getUTCDate(),
    );

    return new Date(Date.UTC(year, month - 1, day));
  }

  private normalizeDateOnly(date: Date): Date {
    return new Date(
      Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
    );
  }

  private formatDateKey(date: Date): string {
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    const d = String(date.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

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
}
