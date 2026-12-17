import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  CategoryType,
  Income,
  IncomeItem,
  IncomeRecurrenceStatus,
  IncomeStatus,
  IncomeType,
  Prisma,
  Role,
} from '@prisma/client';

import { currentPeriodInTimezone } from '../plan/plan.service';
import { PlanService } from '../plan/plan.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateIncomeDto } from './dto/create-income.dto';
import { QueryIncomeItemsDto } from './dto/query-income-items.dto';
import { QueryIncomesDto } from './dto/query-incomes.dto';
import { ReceiveIncomeItemDto } from './dto/receive-income-item.dto';
import { UpdateIncomeItemDto } from './dto/update-income-item.dto';
import { UpdateIncomeDto } from './dto/update-income.dto';

/** Receita com seus IncomeItems gerados. */
export type IncomeWithItems = Income & { incomeItems: IncomeItem[] };

/** Resultado paginado da listagem de receitas. */
export interface PaginatedIncomes {
  data: Income[];
  total: number;
  page: number;
}

/** Item de receita hidratado com categoria, receita pai e membro recebedor (sem N+1). */
export type IncomeItemWithDetails = IncomeItem & {
  income: {
    title: string;
    categoryId: string;
    type: IncomeType;
    category: {
      id: string;
      name: string;
      color: string;
      icon: string;
    };
  };
  receivedBy: {
    id: string;
    name: string;
    initials: string;
    avatarColor: string;
  } | null;
  skippedBy?: {
    id: string;
    name: string;
    initials: string;
    avatarColor: string;
  } | null;
};

/** Agrupamento mensal de recebimentos pendentes, confirmados e dispensados. */
export interface MonthlyIncomeItems {
  pending: IncomeItemWithDetails[];
  received: IncomeItemWithDetails[];
  skipped: IncomeItemWithDetails[];
}

/**
 * IncomeService — CRUD de receitas e gestão de recebimentos mensais.
 *
 * Isolamento multi-tenant (RN-01 / §8.3): TODAS as queries filtram por
 * `familyAccountId`, derivado exclusivamente do JWT.
 * RN-04 / §8.2: todos os valores são inteiros em CENTAVOS.
 */
@Injectable()
export class IncomeService {
  private static readonly RECURRENT_PROJECTION_MONTHS = 12;

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly planService?: PlanService,
  ) {}

  /**
   * Lista receitas ativas do workspace (deletedAt IS NULL).
   */
  async findAll(
    familyAccountId: string,
    query: QueryIncomesDto,
  ): Promise<PaginatedIncomes> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 500;

    const where: Prisma.IncomeWhereInput = {
      familyAccountId,
      deletedAt: null,
      ...(query.type !== undefined ? { type: query.type } : {}),
      ...(query.categoryId !== undefined
        ? { categoryId: query.categoryId }
        : {}),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.income.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.income.count({ where }),
    ]);

    return { data, total, page };
  }

  /**
   * Detalhe de uma receita ativa com seus IncomeItems.
   */
  async findOne(
    familyAccountId: string,
    id: string,
  ): Promise<IncomeWithItems> {
    const income = await this.prisma.income.findFirst({
      where: { id, familyAccountId, deletedAt: null },
      include: {
        incomeItems: { orderBy: { installmentNumber: 'asc' } },
      },
    });

    if (!income) {
      throw new NotFoundException('Receita não encontrada.');
    }

    return income;
  }

  /**
   * Cria uma receita e gera os IncomeItems (SINGLE, INSTALLMENT ou RECURRENT).
   */
  async create(
    familyAccountId: string,
    createdById: string,
    dto: CreateIncomeDto,
    userRole?: Role,
  ): Promise<IncomeWithItems> {
    if (this.planService && userRole) {
      await this.planService.assertMemberCanWrite(familyAccountId, userRole);
    }

    await this.assertIncomeCategoryInScope(familyAccountId, dto.categoryId);

    const dueDate = this.parseDateOnly(dto.dueDate, 'dueDate inválido.');

    return this.prisma.$transaction(async (tx) => {
      const income = await tx.income.create({
        data: {
          title: dto.title.trim(),
          description: dto.description?.trim() ?? null,
          type: dto.type,
          totalAmount: dto.totalAmount,
          categoryId: dto.categoryId,
          familyAccountId,
          createdById,
        },
      });

      const items = this.buildIncomeItems(income, dueDate, createdById, dto);

      await tx.incomeItem.createMany({ data: items });

      const incomeItems = await tx.incomeItem.findMany({
        where: { incomeId: income.id },
        orderBy: { installmentNumber: 'asc' },
      });

      return { ...income, incomeItems };
    });
  }

  /**
   * Atualiza parcialmente uma receita ativa.
   * Alteração de `totalAmount` propaga apenas para IncomeItems PENDING.
   */
  async update(
    familyAccountId: string,
    id: string,
    dto: UpdateIncomeDto,
    userRole?: Role,
  ): Promise<Income> {
    if (this.planService && userRole) {
      await this.planService.assertMemberCanWrite(familyAccountId, userRole);
    }

    const income = await this.findOneOrFail(familyAccountId, id);

    if (dto.categoryId !== undefined) {
      await this.assertIncomeCategoryInScope(familyAccountId, dto.categoryId);
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.income.update({
        where: { id },
        data: {
          ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
          ...(dto.description !== undefined
            ? { description: dto.description.trim() }
            : {}),
          ...(dto.categoryId !== undefined
            ? { categoryId: dto.categoryId }
            : {}),
          ...(dto.totalAmount !== undefined
            ? { totalAmount: dto.totalAmount }
            : {}),
        },
      });

      if (dto.totalAmount !== undefined && dto.totalAmount !== income.totalAmount) {
        let newExpectedAmount = dto.totalAmount;
        let totalInst = 0;

        if (income.type === IncomeType.INSTALLMENT) {
          const firstItem = await tx.incomeItem.findFirst({
            where: { incomeId: id },
          });
          if (firstItem && firstItem.totalInstallments > 0) {
            totalInst = firstItem.totalInstallments;
            newExpectedAmount = Math.floor(dto.totalAmount / totalInst);
          }
        }

        await tx.incomeItem.updateMany({
          where: {
            incomeId: id,
            status: IncomeStatus.PENDING,
          },
          data: { expectedAmount: newExpectedAmount },
        });

        if (income.type === IncomeType.INSTALLMENT && totalInst > 0) {
          const lastItem = await tx.incomeItem.findFirst({
            where: { incomeId: id, installmentNumber: totalInst },
          });
          if (lastItem && lastItem.status === IncomeStatus.PENDING) {
            const remainder = dto.totalAmount - newExpectedAmount * totalInst;
            if (remainder > 0) {
              await tx.incomeItem.update({
                where: { id: lastItem.id },
                data: { expectedAmount: newExpectedAmount + remainder },
              });
            }
          }
        }
      }

      return updated;
    });
  }

  /**
   * Exclusão inteligente: física se não houver itens recebidos; caso contrário
   * remove apenas os PENDING futuros e faz soft delete na receita.
   */
  async softDelete(
    familyAccountId: string,
    id: string,
    userRole?: Role,
  ): Promise<void> {
    if (this.planService && userRole) {
      await this.planService.assertMemberCanWrite(familyAccountId, userRole);
    }

    await this.findOneOrFail(familyAccountId, id);

    await this.prisma.$transaction(async (tx) => {
      const receivedCount = await tx.incomeItem.count({
        where: { incomeId: id, status: IncomeStatus.RECEIVED },
      });

      if (receivedCount === 0) {
        await tx.incomeItem.deleteMany({ where: { incomeId: id } });
        await tx.income.delete({ where: { id } });
      } else {
        await tx.incomeItem.deleteMany({
          where: { incomeId: id, status: IncomeStatus.PENDING },
        });
        await tx.income.update({
          where: { id },
          data: { deletedAt: new Date() },
        });
      }
    });
  }

  /**
   * Encerra a recorrência de uma receita RECURRENT, removendo itens PENDING futuros.
   */
  async cancelRecurrence(
    familyAccountId: string,
    id: string,
    userRole?: Role,
  ): Promise<Income> {
    if (this.planService && userRole) {
      await this.planService.assertMemberCanWrite(familyAccountId, userRole);
    }

    const income = await this.findOneOrFail(familyAccountId, id);

    if (income.type !== IncomeType.RECURRENT) {
      throw new BadRequestException(
        'Apenas receitas recorrentes podem ter a recorrência encerrada.',
      );
    }

    if (income.statusRecurrence === IncomeRecurrenceStatus.CANCELLED) {
      throw new BadRequestException('A recorrência já está encerrada.');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.incomeItem.deleteMany({
        where: {
          incomeId: id,
          status: IncomeStatus.PENDING,
        },
      });

      return tx.income.update({
        where: { id },
        data: { statusRecurrence: IncomeRecurrenceStatus.CANCELLED },
      });
    });
  }

  /**
   * Lista os recebimentos pendentes e confirmados do mês de referência em 2 queries sem N+1.
   */
  async getMonthItems(
    familyAccountId: string,
    query: QueryIncomeItemsDto,
  ): Promise<MonthlyIncomeItems> {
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

    const itemInclude = {
      income: {
        select: {
          title: true,
          categoryId: true,
          type: true,
          category: {
            select: { id: true, name: true, color: true, icon: true },
          },
        },
      },
      receivedBy: {
        select: { id: true, name: true, initials: true, avatarColor: true },
      },
      skippedBy: {
        select: { id: true, name: true, initials: true, avatarColor: true },
      },
    } as const;

    const [pending, received, skipped] = await this.prisma.$transaction([
      this.prisma.incomeItem.findMany({
        where: {
          status: IncomeStatus.PENDING,
          dueDate: { gte: monthStart, lte: monthEnd },
          income: { familyAccountId, deletedAt: null },
        },
        include: itemInclude,
        orderBy: { dueDate: 'asc' },
      }),
      this.prisma.incomeItem.findMany({
        where: {
          status: IncomeStatus.RECEIVED,
          receivedAt: { gte: monthStart, lte: this.endOfDay(monthEnd) },
          income: { familyAccountId },
        },
        include: itemInclude,
        orderBy: { receivedAt: 'desc' },
      }),
      this.prisma.incomeItem.findMany({
        where: {
          status: IncomeStatus.SKIPPED,
          dueDate: { gte: monthStart, lte: monthEnd },
          income: { familyAccountId, deletedAt: null },
        },
        include: itemInclude,
        orderBy: { skippedAt: 'desc' },
      }),
    ]);

    return { pending, received, skipped };
  }

  /**
   * Confirma o recebimento de um IncomeItem PENDING.
   */
  async receive(
    familyAccountId: string,
    id: string,
    receivedById: string,
    dto: ReceiveIncomeItemDto,
    userRole?: Role,
  ): Promise<IncomeItemWithDetails> {
    if (this.planService && userRole) {
      await this.planService.assertMemberCanWrite(familyAccountId, userRole);
    }

    const item = await this.findItemInScope(familyAccountId, id);

    if (item.status !== IncomeStatus.PENDING) {
      throw new BadRequestException(
        item.status === IncomeStatus.RECEIVED
          ? 'Este recebimento já foi confirmado.'
          : 'Este recebimento foi dispensado neste mês. Restaure-o antes de confirmar.',
      );
    }

    const receivedAt = dto.receivedAt
      ? this.parseDateTime(dto.receivedAt, 'receivedAt inválido.')
      : new Date();

    return this.prisma.incomeItem.update({
      where: { id },
      data: {
        status: IncomeStatus.RECEIVED,
        receivedAmount: dto.receivedAmount,
        receivedAt,
        receivedById,
        notes: dto.notes?.trim() ?? item.notes,
      },
      include: {
        income: {
          select: {
            title: true,
            categoryId: true,
            type: true,
            category: {
              select: { id: true, name: true, color: true, icon: true },
            },
          },
        },
        receivedBy: {
          select: { id: true, name: true, initials: true, avatarColor: true },
        },
      },
    });
  }

  /**
   * Desfaz a confirmação de recebimento de um IncomeItem.
   */
  async undoReceive(
    familyAccountId: string,
    id: string,
    userRole?: Role,
  ): Promise<IncomeItem> {
    if (this.planService && userRole) {
      await this.planService.assertMemberCanWrite(familyAccountId, userRole);
    }

    const item = await this.prisma.incomeItem.findFirst({
      where: {
        id,
        income: { familyAccountId },
      },
      include: {
        income: { select: { id: true, deletedAt: true } },
      },
    });

    if (!item) {
      throw new NotFoundException('Item de receita não encontrado.');
    }

    if (item.status === IncomeStatus.PENDING) {
      throw new BadRequestException('Este item não está confirmado como recebido.');
    }

    if (item.income.deletedAt !== null) {
      await this.prisma.$transaction(async (tx) => {
        await tx.incomeItem.delete({ where: { id } });
        const remainingReceived = await tx.incomeItem.count({
          where: { incomeId: item.incomeId, status: IncomeStatus.RECEIVED },
        });
        if (remainingReceived === 0) {
          await tx.incomeItem.deleteMany({ where: { incomeId: item.incomeId } });
          await tx.income.delete({ where: { id: item.incomeId } });
        }
      });

      return {
        ...item,
        status: IncomeStatus.PENDING,
        receivedAmount: null,
        receivedAt: null,
        receivedById: null,
        notes: null,
      };
    }

    return this.prisma.incomeItem.update({
      where: { id },
      data: {
        status: IncomeStatus.PENDING,
        receivedAmount: null,
        receivedAt: null,
        receivedById: null,
        notes: null,
      },
    });
  }

  /**
   * Atualiza valor previsto, data ou observação de um IncomeItem PENDING.
   */
  async updateItem(
    familyAccountId: string,
    id: string,
    dto: UpdateIncomeItemDto,
    userRole?: Role,
  ): Promise<IncomeItem> {
    if (this.planService && userRole) {
      await this.planService.assertMemberCanWrite(familyAccountId, userRole);
    }

    const item = await this.findItemInScope(familyAccountId, id);

    if (item.status !== IncomeStatus.PENDING) {
      throw new BadRequestException(
        item.status === IncomeStatus.RECEIVED
          ? 'Não é possível editar um recebimento já confirmado.'
          : 'Não é possível editar um recebimento dispensado.',
      );
    }

    return this.prisma.incomeItem.update({
      where: { id },
      data: {
        ...(dto.expectedAmount !== undefined
          ? { expectedAmount: dto.expectedAmount }
          : {}),
        ...(dto.dueDate !== undefined
          ? { dueDate: this.parseDateOnly(dto.dueDate, 'dueDate inválido.') }
          : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes.trim() } : {}),
      },
    });
  }

  /**
   * Dispensa pontualmente um IncomeItem PENDING apenas no mês (SKIPPED).
   */
  async skipItem(
    familyAccountId: string,
    id: string,
    skippedById: string,
    reason?: string,
    userRole?: Role,
  ): Promise<IncomeItem> {
    if (this.planService && userRole) {
      await this.planService.assertMemberCanWrite(familyAccountId, userRole);
    }

    const item = await this.findItemInScope(familyAccountId, id);

    if (item.status !== IncomeStatus.PENDING) {
      throw new BadRequestException(
        item.status === IncomeStatus.RECEIVED
          ? 'Não é possível dispensar um recebimento já confirmado.'
          : 'Este recebimento já foi dispensado neste mês.',
      );
    }

    return this.prisma.incomeItem.update({
      where: { id },
      data: {
        status: IncomeStatus.SKIPPED,
        skippedAt: new Date(),
        skippedById,
        skippedReason: reason?.trim() ? reason.trim() : null,
      },
    });
  }

  /**
   * Restaura um IncomeItem previamente dispensado (SKIPPED) para PENDING.
   */
  async restoreSkippedItem(
    familyAccountId: string,
    id: string,
    userRole?: Role,
  ): Promise<IncomeItem> {
    if (this.planService && userRole) {
      await this.planService.assertMemberCanWrite(familyAccountId, userRole);
    }

    const item = await this.findItemInScope(familyAccountId, id);

    if (item.status !== IncomeStatus.SKIPPED) {
      throw new BadRequestException(
        'Apenas recebimentos dispensados podem ser restaurados.',
      );
    }

    return this.prisma.incomeItem.update({
      where: { id },
      data: {
        status: IncomeStatus.PENDING,
        skippedAt: null,
        skippedById: null,
        skippedReason: null,
      },
    });
  }

  private buildIncomeItems(
    income: Income,
    dueDate: Date,
    createdById: string,
    dto: CreateIncomeDto,
  ): Prisma.IncomeItemCreateManyInput[] {
    switch (income.type) {
      case IncomeType.SINGLE: {
        const markReceived = dto.markAsReceived === true;
        return [
          {
            incomeId: income.id,
            dueDate,
            installmentNumber: 1,
            totalInstallments: 1,
            expectedAmount: income.totalAmount,
            status: markReceived ? IncomeStatus.RECEIVED : IncomeStatus.PENDING,
            ...(markReceived
              ? {
                  receivedAmount: income.totalAmount,
                  receivedAt: new Date(),
                  receivedById: createdById,
                }
              : {}),
          },
        ];
      }
      case IncomeType.INSTALLMENT: {
        const total = dto.totalInstallments;
        if (total === undefined || total < 2) {
          throw new BadRequestException(
            'totalInstallments é obrigatório (mínimo 2) para receitas parceladas.',
          );
        }

        const baseAmount = Math.floor(income.totalAmount / total);
        const lastAmount = income.totalAmount - baseAmount * (total - 1);

        const items: Prisma.IncomeItemCreateManyInput[] = [];
        for (let i = 1; i <= total; i += 1) {
          items.push({
            incomeId: income.id,
            dueDate: this.addMonths(dueDate, i - 1),
            installmentNumber: i,
            totalInstallments: total,
            expectedAmount: i === total ? lastAmount : baseAmount,
            status: IncomeStatus.PENDING,
          });
        }
        return items;
      }
      case IncomeType.RECURRENT: {
        const items: Prisma.IncomeItemCreateManyInput[] = [];
        for (let i = 0; i < IncomeService.RECURRENT_PROJECTION_MONTHS; i += 1) {
          items.push({
            incomeId: income.id,
            dueDate: this.addMonths(dueDate, i),
            installmentNumber: i + 1,
            totalInstallments: 0,
            expectedAmount: income.totalAmount,
            status: IncomeStatus.PENDING,
          });
        }
        return items;
      }
      default:
        throw new BadRequestException('Tipo de receita não suportado.');
    }
  }

  private async assertIncomeCategoryInScope(
    familyAccountId: string,
    categoryId: string,
  ): Promise<void> {
    const category = await this.prisma.category.findFirst({
      where: { id: categoryId, familyAccountId },
      select: { id: true, type: true },
    });

    if (!category) {
      throw new NotFoundException('Categoria não encontrada.');
    }

    if (category.type !== CategoryType.INCOME) {
      throw new BadRequestException(
        'A categoria selecionada não pertence ao tipo Receita.',
      );
    }
  }

  private async findOneOrFail(
    familyAccountId: string,
    id: string,
  ): Promise<Income> {
    const income = await this.prisma.income.findFirst({
      where: { id, familyAccountId, deletedAt: null },
    });

    if (!income) {
      throw new NotFoundException('Receita não encontrada.');
    }

    return income;
  }

  private async findItemInScope(
    familyAccountId: string,
    id: string,
  ): Promise<IncomeItem> {
    const item = await this.prisma.incomeItem.findFirst({
      where: {
        id,
        income: { familyAccountId, deletedAt: null },
      },
    });

    if (!item) {
      throw new NotFoundException('Item de receita não encontrado.');
    }

    return item;
  }

  private resolveReferencePeriod(query: QueryIncomeItemsDto): {
    month: number;
    year: number;
  } {
    const current = currentPeriodInTimezone(new Date());
    return {
      month: query.month ?? current.month,
      year: query.year ?? current.year,
    };
  }

  private parseDateOnly(value: string, message: string): Date {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException(message);
    }

    return new Date(
      Date.UTC(
        parsed.getUTCFullYear(),
        parsed.getUTCMonth(),
        parsed.getUTCDate(),
      ),
    );
  }

  private parseDateTime(value: string, message: string): Date {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException(message);
    }
    return parsed;
  }

  private addMonths(date: Date, months: number): Date {
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    const day = date.getUTCDate();

    const targetMonthIndex = month + months;
    const targetYear = year + Math.floor(targetMonthIndex / 12);
    const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;

    const lastDayOfTargetMonth = new Date(
      Date.UTC(targetYear, normalizedMonth + 1, 0),
    ).getUTCDate();

    const clampedDay = Math.min(day, lastDayOfTargetMonth);

    return new Date(Date.UTC(targetYear, normalizedMonth, clampedDay));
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
