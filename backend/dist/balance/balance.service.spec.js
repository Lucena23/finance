"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const plan_required_exception_1 = require("../plan/plan-required.exception");
const balance_service_1 = require("./balance.service");
describe('BalanceService — Saldo Real, Auditoria, Virada de Mês e Horizonte', () => {
    let service;
    let planService;
    let prisma;
    beforeEach(() => {
        planService = {
            assertMonthAccess: jest.fn().mockResolvedValue(undefined),
            assertMemberCanWrite: jest.fn().mockResolvedValue(undefined),
        };
        prisma = {
            $transaction: jest.fn(async (arg) => Promise.all(arg)),
            monthlyBalanceConfig: {
                findUnique: jest.fn().mockResolvedValue(null),
                upsert: jest.fn().mockResolvedValue({}),
            },
            incomeItem: { findMany: jest.fn().mockResolvedValue([]) },
            paymentItem: { findMany: jest.fn().mockResolvedValue([]) },
            balanceAdjustment: {
                findMany: jest.fn().mockResolvedValue([]),
                create: jest.fn().mockResolvedValue({ id: 'adj-1' }),
            },
        };
        service = new balance_service_1.BalanceService(prisma, planService);
    });
    it('calcula currentRealBalance e projectedEndOfMonthBalance corretamente em centavos', async () => {
        prisma.monthlyBalanceConfig.findUnique.mockResolvedValue({
            openingBalance: 100000,
            rolloverConfirmedAt: new Date(),
        });
        prisma.incomeItem.findMany
            .mockResolvedValueOnce([{ expectedAmount: 500000, receivedAmount: 500000 }])
            .mockResolvedValueOnce([{ expectedAmount: 120000 }]);
        prisma.paymentItem.findMany
            .mockResolvedValueOnce([{ expectedAmount: 320000, paidAmount: 320000 }])
            .mockResolvedValueOnce([{ expectedAmount: 150000 }]);
        prisma.balanceAdjustment.findMany.mockResolvedValue([
            {
                id: 'adj-1',
                previousBalance: 280000,
                newBalance: 300000,
                deltaAmount: 20000,
                notes: 'Acerto carteira',
                createdAt: new Date('2026-11-10T12:00:00Z'),
                createdBy: {
                    id: 'user-2',
                    name: 'Maria',
                    initials: 'MA',
                    avatarColor: '#8b5cf6',
                },
            },
        ]);
        const summary = await service.getSummary('fam-1', {
            year: 2026,
            month: 11,
        });
        expect(summary.currentRealBalance).toBe(300000);
        expect(summary.projectedEndOfMonthBalance).toBe(270000);
        expect(summary.lastAdjustment?.adjustedBy.name).toBe('Maria');
    });
    it('adjustBalance grava auditoria do membro que modificou e bloqueia MEMBER no plano Free', async () => {
        prisma.monthlyBalanceConfig.findUnique.mockResolvedValue({
            openingBalance: 50000,
            rolloverConfirmedAt: new Date(),
        });
        prisma.balanceAdjustment.findMany.mockResolvedValue([]);
        await service.adjustBalance('fam-1', 'member-1', client_1.Role.MEMBER, {
            newBalance: 185000,
            year: 2026,
            month: 11,
            notes: 'Saldo real conta corrente',
        });
        expect(planService.assertMemberCanWrite).toHaveBeenCalledWith('fam-1', client_1.Role.MEMBER);
        expect(prisma.balanceAdjustment.create).toHaveBeenCalledWith({
            data: expect.objectContaining({
                familyAccountId: 'fam-1',
                year: 2026,
                month: 11,
                previousBalance: 50000,
                newBalance: 185000,
                deltaAmount: 135000,
                createdById: 'member-1',
            }),
        });
        planService.assertMemberCanWrite.mockRejectedValueOnce(new plan_required_exception_1.PlanRequiredException('FAMILY_PLAN_EXPIRED', 'Expirado'));
        await expect(service.adjustBalance('fam-1', 'member-1', client_1.Role.MEMBER, {
            newBalance: 0,
        })).rejects.toBeInstanceOf(plan_required_exception_1.PlanRequiredException);
    });
    it('sinaliza needsRolloverConfirmation quando mês anterior fechou diferente de zero e desativa após confirmação', async () => {
        jest.useFakeTimers().setSystemTime(new Date('2026-12-01T14:00:00Z'));
        prisma.monthlyBalanceConfig.findUnique
            .mockResolvedValueOnce(null)
            .mockResolvedValueOnce({ openingBalance: 250000, rolloverConfirmedAt: new Date() });
        const beforeConfirm = await service.getSummary('fam-1', {
            year: 2026,
            month: 12,
        });
        expect(beforeConfirm.needsRolloverConfirmation).toBe(true);
        expect(beforeConfirm.previousMonthClosingBalance).toBe(250000);
        expect(beforeConfirm.previousPeriod).toEqual({ year: 2026, month: 11 });
        prisma.monthlyBalanceConfig.findUnique.mockResolvedValue({
            openingBalance: 0,
            rolloverConfirmedAt: new Date(),
        });
        const afterReset = await service.confirmRollover('fam-1', 'user-1', client_1.Role.ADMIN, { action: client_1.RolloverAction.RESET, year: 2026, month: 12 });
        expect(prisma.monthlyBalanceConfig.upsert).toHaveBeenCalledWith(expect.objectContaining({
            create: expect.objectContaining({
                openingBalance: 0,
                rolloverAction: client_1.RolloverAction.RESET,
                rolloverConfirmedById: 'user-1',
            }),
        }));
        expect(afterReset.needsRolloverConfirmation).toBe(false);
        await expect(service.confirmRollover('fam-1', 'user-1', client_1.Role.ADMIN, {
            action: client_1.RolloverAction.ADJUST,
            year: 2026,
            month: 12,
        })).rejects.toBeInstanceOf(common_1.BadRequestException);
        jest.useRealTimers();
    });
    it('getHorizon detecta exatamente o dia em que o saldo fica negativo por descasamento de datas', async () => {
        jest.useFakeTimers().setSystemTime(new Date('2026-11-05T14:00:00Z'));
        prisma.monthlyBalanceConfig.findUnique.mockResolvedValue({
            openingBalance: 50000,
            rolloverConfirmedAt: new Date(),
        });
        prisma.incomeItem.findMany
            .mockResolvedValueOnce([])
            .mockResolvedValueOnce([])
            .mockResolvedValueOnce([
            { dueDate: new Date('2026-11-15T00:00:00Z'), expectedAmount: 300000 },
        ]);
        prisma.paymentItem.findMany
            .mockResolvedValueOnce([])
            .mockResolvedValueOnce([])
            .mockResolvedValueOnce([
            { dueDate: new Date('2026-11-10T00:00:00Z'), expectedAmount: 120000 },
        ]);
        const horizon = await service.getHorizon('fam-1', { months: 2 });
        expect(horizon.startingBalance).toBe(50000);
        expect(horizon.firstNegativeDate).toBe('2026-11-10');
        expect(horizon.lowestProjectedBalance).toBe(-70000);
        expect(horizon.months).toHaveLength(2);
        const day10 = horizon.months[0].days.find((d) => d.day === 10);
        const day15 = horizon.months[0].days.find((d) => d.day === 15);
        expect(day10?.projectedBalance).toBe(-70000);
        expect(day10?.isNegative).toBe(true);
        expect(day15?.projectedBalance).toBe(230000);
        expect(day15?.isNegative).toBe(false);
        jest.useRealTimers();
    });
});
//# sourceMappingURL=balance.service.spec.js.map