"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var IncomeService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.IncomeService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const plan_service_1 = require("../plan/plan.service");
const plan_service_2 = require("../plan/plan.service");
const prisma_service_1 = require("../prisma/prisma.service");
let IncomeService = IncomeService_1 = class IncomeService {
    constructor(prisma, planService) {
        this.prisma = prisma;
        this.planService = planService;
    }
    async findAll(familyAccountId, query) {
        const page = query.page ?? 1;
        const limit = query.limit ?? 500;
        const where = {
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
    async findOne(familyAccountId, id) {
        const income = await this.prisma.income.findFirst({
            where: { id, familyAccountId, deletedAt: null },
            include: {
                incomeItems: { orderBy: { installmentNumber: 'asc' } },
            },
        });
        if (!income) {
            throw new common_1.NotFoundException('Receita não encontrada.');
        }
        return income;
    }
    async create(familyAccountId, createdById, dto, userRole) {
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
    async update(familyAccountId, id, dto, userRole) {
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
                if (income.type === client_1.IncomeType.INSTALLMENT) {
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
                        status: client_1.IncomeStatus.PENDING,
                    },
                    data: { expectedAmount: newExpectedAmount },
                });
                if (income.type === client_1.IncomeType.INSTALLMENT && totalInst > 0) {
                    const lastItem = await tx.incomeItem.findFirst({
                        where: { incomeId: id, installmentNumber: totalInst },
                    });
                    if (lastItem && lastItem.status === client_1.IncomeStatus.PENDING) {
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
    async softDelete(familyAccountId, id, userRole) {
        if (this.planService && userRole) {
            await this.planService.assertMemberCanWrite(familyAccountId, userRole);
        }
        await this.findOneOrFail(familyAccountId, id);
        await this.prisma.$transaction(async (tx) => {
            const receivedCount = await tx.incomeItem.count({
                where: { incomeId: id, status: client_1.IncomeStatus.RECEIVED },
            });
            if (receivedCount === 0) {
                await tx.incomeItem.deleteMany({ where: { incomeId: id } });
                await tx.income.delete({ where: { id } });
            }
            else {
                await tx.incomeItem.deleteMany({
                    where: { incomeId: id, status: client_1.IncomeStatus.PENDING },
                });
                await tx.income.update({
                    where: { id },
                    data: { deletedAt: new Date() },
                });
            }
        });
    }
    async cancelRecurrence(familyAccountId, id, userRole) {
        if (this.planService && userRole) {
            await this.planService.assertMemberCanWrite(familyAccountId, userRole);
        }
        const income = await this.findOneOrFail(familyAccountId, id);
        if (income.type !== client_1.IncomeType.RECURRENT) {
            throw new common_1.BadRequestException('Apenas receitas recorrentes podem ter a recorrência encerrada.');
        }
        if (income.statusRecurrence === client_1.IncomeRecurrenceStatus.CANCELLED) {
            throw new common_1.BadRequestException('A recorrência já está encerrada.');
        }
        return this.prisma.$transaction(async (tx) => {
            await tx.incomeItem.deleteMany({
                where: {
                    incomeId: id,
                    status: client_1.IncomeStatus.PENDING,
                },
            });
            return tx.income.update({
                where: { id },
                data: { statusRecurrence: client_1.IncomeRecurrenceStatus.CANCELLED },
            });
        });
    }
    async getMonthItems(familyAccountId, query) {
        if (this.planService) {
            await this.planService.assertMonthAccess(familyAccountId, query.month, query.year);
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
        };
        const [pending, received, skipped] = await this.prisma.$transaction([
            this.prisma.incomeItem.findMany({
                where: {
                    status: client_1.IncomeStatus.PENDING,
                    dueDate: { gte: monthStart, lte: monthEnd },
                    income: { familyAccountId, deletedAt: null },
                },
                include: itemInclude,
                orderBy: { dueDate: 'asc' },
            }),
            this.prisma.incomeItem.findMany({
                where: {
                    status: client_1.IncomeStatus.RECEIVED,
                    receivedAt: { gte: monthStart, lte: this.endOfDay(monthEnd) },
                    income: { familyAccountId },
                },
                include: itemInclude,
                orderBy: { receivedAt: 'desc' },
            }),
            this.prisma.incomeItem.findMany({
                where: {
                    status: client_1.IncomeStatus.SKIPPED,
                    dueDate: { gte: monthStart, lte: monthEnd },
                    income: { familyAccountId, deletedAt: null },
                },
                include: itemInclude,
                orderBy: { skippedAt: 'desc' },
            }),
        ]);
        return { pending, received, skipped };
    }
    async receive(familyAccountId, id, receivedById, dto, userRole) {
        if (this.planService && userRole) {
            await this.planService.assertMemberCanWrite(familyAccountId, userRole);
        }
        const item = await this.findItemInScope(familyAccountId, id);
        if (item.status !== client_1.IncomeStatus.PENDING) {
            throw new common_1.BadRequestException(item.status === client_1.IncomeStatus.RECEIVED
                ? 'Este recebimento já foi confirmado.'
                : 'Este recebimento foi dispensado neste mês. Restaure-o antes de confirmar.');
        }
        const receivedAt = dto.receivedAt
            ? this.parseDateTime(dto.receivedAt, 'receivedAt inválido.')
            : new Date();
        return this.prisma.incomeItem.update({
            where: { id },
            data: {
                status: client_1.IncomeStatus.RECEIVED,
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
    async undoReceive(familyAccountId, id, userRole) {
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
            throw new common_1.NotFoundException('Item de receita não encontrado.');
        }
        if (item.status === client_1.IncomeStatus.PENDING) {
            throw new common_1.BadRequestException('Este item não está confirmado como recebido.');
        }
        if (item.income.deletedAt !== null) {
            await this.prisma.$transaction(async (tx) => {
                await tx.incomeItem.delete({ where: { id } });
                const remainingReceived = await tx.incomeItem.count({
                    where: { incomeId: item.incomeId, status: client_1.IncomeStatus.RECEIVED },
                });
                if (remainingReceived === 0) {
                    await tx.incomeItem.deleteMany({ where: { incomeId: item.incomeId } });
                    await tx.income.delete({ where: { id: item.incomeId } });
                }
            });
            return {
                ...item,
                status: client_1.IncomeStatus.PENDING,
                receivedAmount: null,
                receivedAt: null,
                receivedById: null,
                notes: null,
            };
        }
        return this.prisma.incomeItem.update({
            where: { id },
            data: {
                status: client_1.IncomeStatus.PENDING,
                receivedAmount: null,
                receivedAt: null,
                receivedById: null,
                notes: null,
            },
        });
    }
    async updateItem(familyAccountId, id, dto, userRole) {
        if (this.planService && userRole) {
            await this.planService.assertMemberCanWrite(familyAccountId, userRole);
        }
        const item = await this.findItemInScope(familyAccountId, id);
        if (item.status !== client_1.IncomeStatus.PENDING) {
            throw new common_1.BadRequestException(item.status === client_1.IncomeStatus.RECEIVED
                ? 'Não é possível editar um recebimento já confirmado.'
                : 'Não é possível editar um recebimento dispensado.');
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
    async skipItem(familyAccountId, id, skippedById, reason, userRole) {
        if (this.planService && userRole) {
            await this.planService.assertMemberCanWrite(familyAccountId, userRole);
        }
        const item = await this.findItemInScope(familyAccountId, id);
        if (item.status !== client_1.IncomeStatus.PENDING) {
            throw new common_1.BadRequestException(item.status === client_1.IncomeStatus.RECEIVED
                ? 'Não é possível dispensar um recebimento já confirmado.'
                : 'Este recebimento já foi dispensado neste mês.');
        }
        return this.prisma.incomeItem.update({
            where: { id },
            data: {
                status: client_1.IncomeStatus.SKIPPED,
                skippedAt: new Date(),
                skippedById,
                skippedReason: reason?.trim() ? reason.trim() : null,
            },
        });
    }
    async restoreSkippedItem(familyAccountId, id, userRole) {
        if (this.planService && userRole) {
            await this.planService.assertMemberCanWrite(familyAccountId, userRole);
        }
        const item = await this.findItemInScope(familyAccountId, id);
        if (item.status !== client_1.IncomeStatus.SKIPPED) {
            throw new common_1.BadRequestException('Apenas recebimentos dispensados podem ser restaurados.');
        }
        return this.prisma.incomeItem.update({
            where: { id },
            data: {
                status: client_1.IncomeStatus.PENDING,
                skippedAt: null,
                skippedById: null,
                skippedReason: null,
            },
        });
    }
    buildIncomeItems(income, dueDate, createdById, dto) {
        switch (income.type) {
            case client_1.IncomeType.SINGLE: {
                const markReceived = dto.markAsReceived === true;
                return [
                    {
                        incomeId: income.id,
                        dueDate,
                        installmentNumber: 1,
                        totalInstallments: 1,
                        expectedAmount: income.totalAmount,
                        status: markReceived ? client_1.IncomeStatus.RECEIVED : client_1.IncomeStatus.PENDING,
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
            case client_1.IncomeType.INSTALLMENT: {
                const total = dto.totalInstallments;
                if (total === undefined || total < 2) {
                    throw new common_1.BadRequestException('totalInstallments é obrigatório (mínimo 2) para receitas parceladas.');
                }
                const baseAmount = Math.floor(income.totalAmount / total);
                const lastAmount = income.totalAmount - baseAmount * (total - 1);
                const items = [];
                for (let i = 1; i <= total; i += 1) {
                    items.push({
                        incomeId: income.id,
                        dueDate: this.addMonths(dueDate, i - 1),
                        installmentNumber: i,
                        totalInstallments: total,
                        expectedAmount: i === total ? lastAmount : baseAmount,
                        status: client_1.IncomeStatus.PENDING,
                    });
                }
                return items;
            }
            case client_1.IncomeType.RECURRENT: {
                const items = [];
                for (let i = 0; i < IncomeService_1.RECURRENT_PROJECTION_MONTHS; i += 1) {
                    items.push({
                        incomeId: income.id,
                        dueDate: this.addMonths(dueDate, i),
                        installmentNumber: i + 1,
                        totalInstallments: 0,
                        expectedAmount: income.totalAmount,
                        status: client_1.IncomeStatus.PENDING,
                    });
                }
                return items;
            }
            default:
                throw new common_1.BadRequestException('Tipo de receita não suportado.');
        }
    }
    async assertIncomeCategoryInScope(familyAccountId, categoryId) {
        const category = await this.prisma.category.findFirst({
            where: { id: categoryId, familyAccountId },
            select: { id: true, type: true },
        });
        if (!category) {
            throw new common_1.NotFoundException('Categoria não encontrada.');
        }
        if (category.type !== client_1.CategoryType.INCOME) {
            throw new common_1.BadRequestException('A categoria selecionada não pertence ao tipo Receita.');
        }
    }
    async findOneOrFail(familyAccountId, id) {
        const income = await this.prisma.income.findFirst({
            where: { id, familyAccountId, deletedAt: null },
        });
        if (!income) {
            throw new common_1.NotFoundException('Receita não encontrada.');
        }
        return income;
    }
    async findItemInScope(familyAccountId, id) {
        const item = await this.prisma.incomeItem.findFirst({
            where: {
                id,
                income: { familyAccountId, deletedAt: null },
            },
        });
        if (!item) {
            throw new common_1.NotFoundException('Item de receita não encontrado.');
        }
        return item;
    }
    resolveReferencePeriod(query) {
        const current = (0, plan_service_1.currentPeriodInTimezone)(new Date());
        return {
            month: query.month ?? current.month,
            year: query.year ?? current.year,
        };
    }
    parseDateOnly(value, message) {
        const parsed = new Date(value);
        if (Number.isNaN(parsed.getTime())) {
            throw new common_1.BadRequestException(message);
        }
        return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
    }
    parseDateTime(value, message) {
        const parsed = new Date(value);
        if (Number.isNaN(parsed.getTime())) {
            throw new common_1.BadRequestException(message);
        }
        return parsed;
    }
    addMonths(date, months) {
        const year = date.getUTCFullYear();
        const month = date.getUTCMonth();
        const day = date.getUTCDate();
        const targetMonthIndex = month + months;
        const targetYear = year + Math.floor(targetMonthIndex / 12);
        const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
        const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, normalizedMonth + 1, 0)).getUTCDate();
        const clampedDay = Math.min(day, lastDayOfTargetMonth);
        return new Date(Date.UTC(targetYear, normalizedMonth, clampedDay));
    }
    endOfDay(date) {
        return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 23, 59, 59, 999));
    }
};
exports.IncomeService = IncomeService;
IncomeService.RECURRENT_PROJECTION_MONTHS = 12;
exports.IncomeService = IncomeService = IncomeService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(1, (0, common_1.Optional)()),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        plan_service_2.PlanService])
], IncomeService);
//# sourceMappingURL=income.service.js.map