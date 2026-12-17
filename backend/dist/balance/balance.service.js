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
Object.defineProperty(exports, "__esModule", { value: true });
exports.BalanceService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const plan_constants_1 = require("../plan/plan.constants");
const plan_service_1 = require("../plan/plan.service");
const prisma_service_1 = require("../prisma/prisma.service");
let BalanceService = class BalanceService {
    constructor(prisma, planService) {
        this.prisma = prisma;
        this.planService = planService;
    }
    async getSummary(familyAccountId, query) {
        if (this.planService) {
            await this.planService.assertMonthAccess(familyAccountId, query.month, query.year);
        }
        const now = new Date();
        const current = (0, plan_service_1.currentPeriodInTimezone)(now);
        const year = query.year ?? current.year;
        const month = query.month ?? current.month;
        const snapshot = await this.computeMonthSnapshot(familyAccountId, year, month);
        let needsRolloverConfirmation = false;
        let previousPeriod = null;
        let previousMonthClosingBalance = 0;
        const isCurrentMonth = year === current.year && month === current.month;
        if (isCurrentMonth && !snapshot.rolloverConfirmedAt) {
            const prev = this.getPreviousPeriod(year, month);
            const prevSnapshot = await this.computeMonthSnapshot(familyAccountId, prev.year, prev.month);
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
    async adjustBalance(familyAccountId, userId, userRole, dto) {
        if (this.planService) {
            await this.planService.assertMemberCanWrite(familyAccountId, userRole);
        }
        const current = (0, plan_service_1.currentPeriodInTimezone)(new Date());
        const year = dto.year ?? current.year;
        const month = dto.month ?? current.month;
        const snapshot = await this.computeMonthSnapshot(familyAccountId, year, month);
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
    async confirmRollover(familyAccountId, userId, userRole, dto) {
        if (this.planService) {
            await this.planService.assertMemberCanWrite(familyAccountId, userRole);
        }
        const current = (0, plan_service_1.currentPeriodInTimezone)(new Date());
        const year = dto.year ?? current.year;
        const month = dto.month ?? current.month;
        let openingBalance = 0;
        if (dto.action === client_1.RolloverAction.CARRY_OVER) {
            const prev = this.getPreviousPeriod(year, month);
            const prevSnapshot = await this.computeMonthSnapshot(familyAccountId, prev.year, prev.month);
            openingBalance = prevSnapshot.currentRealBalance;
        }
        else if (dto.action === client_1.RolloverAction.ADJUST) {
            if (dto.customBalance === undefined) {
                throw new common_1.BadRequestException('customBalance é obrigatório quando a ação for ADJUST.');
            }
            openingBalance = dto.customBalance;
        }
        else if (dto.action === client_1.RolloverAction.RESET) {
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
    async getHorizon(familyAccountId, query) {
        const monthsCount = query.months ?? 3;
        const now = new Date();
        const current = (0, plan_service_1.currentPeriodInTimezone)(now);
        const todayUtc = this.todayInTimezone(now);
        const todayKey = this.formatDateKey(todayUtc);
        const currentSnapshot = await this.computeMonthSnapshot(familyAccountId, current.year, current.month);
        const startingBalance = currentSnapshot.currentRealBalance;
        const endMonthDate = new Date(Date.UTC(current.year, current.month - 1 + monthsCount, 0));
        const [pendingIncomes, pendingExpenses] = await this.prisma.$transaction([
            this.prisma.incomeItem.findMany({
                where: {
                    status: client_1.IncomeStatus.PENDING,
                    dueDate: { lte: endMonthDate },
                    income: { familyAccountId, deletedAt: null },
                },
                select: { dueDate: true, expectedAmount: true },
            }),
            this.prisma.paymentItem.findMany({
                where: {
                    status: client_1.PaymentStatus.PENDING,
                    dueDate: { lte: endMonthDate },
                    expense: { familyAccountId, deletedAt: null },
                },
                select: { dueDate: true, expectedAmount: true },
            }),
        ]);
        const incomeByDate = new Map();
        for (const item of pendingIncomes) {
            const normalized = this.normalizeDateOnly(item.dueDate);
            const effectiveKey = normalized.getTime() < todayUtc.getTime()
                ? todayKey
                : this.formatDateKey(normalized);
            incomeByDate.set(effectiveKey, (incomeByDate.get(effectiveKey) ?? 0) + item.expectedAmount);
        }
        const expenseByDate = new Map();
        for (const item of pendingExpenses) {
            const normalized = this.normalizeDateOnly(item.dueDate);
            const effectiveKey = normalized.getTime() < todayUtc.getTime()
                ? todayKey
                : this.formatDateKey(normalized);
            expenseByDate.set(effectiveKey, (expenseByDate.get(effectiveKey) ?? 0) + item.expectedAmount);
        }
        let runningBalance = startingBalance;
        let firstNegativeDate = null;
        let lowestProjectedBalance = startingBalance;
        const months = [];
        for (let offset = 0; offset < monthsCount; offset += 1) {
            const refDate = new Date(Date.UTC(current.year, current.month - 1 + offset, 1));
            const colYear = refDate.getUTCFullYear();
            const colMonth = refDate.getUTCMonth() + 1;
            const daysInMonth = new Date(Date.UTC(colYear, colMonth, 0)).getUTCDate();
            const days = [];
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
    async computeMonthSnapshot(familyAccountId, year, month) {
        const monthStart = new Date(Date.UTC(year, month - 1, 1));
        const monthEnd = new Date(Date.UTC(year, month, 0));
        const monthEndInstant = this.endOfDay(monthEnd);
        const [config, receivedIncomes, pendingIncomes, paidExpenses, pendingExpenses, adjustments,] = await this.prisma.$transaction([
            this.prisma.monthlyBalanceConfig.findUnique({
                where: {
                    familyAccountId_year_month: { familyAccountId, year, month },
                },
            }),
            this.prisma.incomeItem.findMany({
                where: {
                    status: client_1.IncomeStatus.RECEIVED,
                    receivedAt: { gte: monthStart, lte: monthEndInstant },
                    income: { familyAccountId },
                },
                select: { expectedAmount: true, receivedAmount: true },
            }),
            this.prisma.incomeItem.findMany({
                where: {
                    status: client_1.IncomeStatus.PENDING,
                    dueDate: { gte: monthStart, lte: monthEnd },
                    income: { familyAccountId, deletedAt: null },
                },
                select: { expectedAmount: true },
            }),
            this.prisma.paymentItem.findMany({
                where: {
                    status: client_1.PaymentStatus.PAID,
                    paidAt: { gte: monthStart, lte: monthEndInstant },
                    expense: { familyAccountId },
                },
                select: { expectedAmount: true, paidAmount: true },
            }),
            this.prisma.paymentItem.findMany({
                where: {
                    status: client_1.PaymentStatus.PENDING,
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
        const totalReceivedMonth = receivedIncomes.reduce((sum, item) => sum + (item.receivedAmount ?? item.expectedAmount), 0);
        const totalPendingIncomeMonth = pendingIncomes.reduce((sum, item) => sum + item.expectedAmount, 0);
        const totalPaidMonth = paidExpenses.reduce((sum, item) => sum + (item.paidAmount ?? item.expectedAmount), 0);
        const totalPendingExpenseMonth = pendingExpenses.reduce((sum, item) => sum + item.expectedAmount, 0);
        const totalAdjustmentsMonth = adjustments.reduce((sum, adj) => sum + adj.deltaAmount, 0);
        const currentRealBalance = openingBalance +
            totalReceivedMonth -
            totalPaidMonth +
            totalAdjustmentsMonth;
        const projectedEndOfMonthBalance = currentRealBalance + totalPendingIncomeMonth - totalPendingExpenseMonth;
        const latest = adjustments[0];
        const lastAdjustment = latest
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
    getPreviousPeriod(year, month) {
        if (month === 1) {
            return { year: year - 1, month: 12 };
        }
        return { year, month: month - 1 };
    }
    todayInTimezone(now) {
        const parts = new Intl.DateTimeFormat('en-CA', {
            timeZone: plan_constants_1.PLAN_TIMEZONE,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).formatToParts(now);
        const year = Number(parts.find((p) => p.type === 'year')?.value ?? now.getUTCFullYear());
        const month = Number(parts.find((p) => p.type === 'month')?.value ?? now.getUTCMonth() + 1);
        const day = Number(parts.find((p) => p.type === 'day')?.value ?? now.getUTCDate());
        return new Date(Date.UTC(year, month - 1, day));
    }
    normalizeDateOnly(date) {
        return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
    }
    formatDateKey(date) {
        const y = date.getUTCFullYear();
        const m = String(date.getUTCMonth() + 1).padStart(2, '0');
        const d = String(date.getUTCDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }
    endOfDay(date) {
        return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 23, 59, 59, 999));
    }
};
exports.BalanceService = BalanceService;
exports.BalanceService = BalanceService = __decorate([
    (0, common_1.Injectable)(),
    __param(1, (0, common_1.Optional)()),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        plan_service_1.PlanService])
], BalanceService);
//# sourceMappingURL=balance.service.js.map