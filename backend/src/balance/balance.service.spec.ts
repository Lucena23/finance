import { BadRequestException } from '@nestjs/common';
import { Role, RolloverAction } from '@prisma/client';

import { PlanRequiredException } from '../plan/plan-required.exception';
import { PlanService } from '../plan/plan.service';
import { PrismaService } from '../prisma/prisma.service';
import { BalanceService } from './balance.service';

describe('BalanceService — Saldo Real, Auditoria, Virada de Mês e Horizonte', () => {
  let service: BalanceService;
  let planService: {
    assertMonthAccess: jest.Mock;
    assertMemberCanWrite: jest.Mock;
  };
  let prisma: {
    $transaction: jest.Mock;
    monthlyBalanceConfig: {
      findUnique: jest.Mock;
      upsert: jest.Mock;
    };
    incomeItem: { findMany: jest.Mock };
    paymentItem: { findMany: jest.Mock };
    balanceAdjustment: {
      findMany: jest.Mock;
      create: jest.Mock;
    };
  };

  beforeEach(() => {
    planService = {
      assertMonthAccess: jest.fn().mockResolvedValue(undefined),
      assertMemberCanWrite: jest.fn().mockResolvedValue(undefined),
    };

    prisma = {
      $transaction: jest.fn(async (arg: Array<Promise<unknown>>) =>
        Promise.all(arg),
      ),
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

    service = new BalanceService(
      prisma as unknown as PrismaService,
      planService as unknown as PlanService,
    );
  });

  it('calcula currentRealBalance e projectedEndOfMonthBalance corretamente em centavos', async () => {
    prisma.monthlyBalanceConfig.findUnique.mockResolvedValue({
      openingBalance: 100000, // R$ 1.000,00
      rolloverConfirmedAt: new Date(),
    });
    // Recebido: R$ 5.000,00 | A Receber: R$ 1.200,00
    prisma.incomeItem.findMany
      .mockResolvedValueOnce([{ expectedAmount: 500000, receivedAmount: 500000 }])
      .mockResolvedValueOnce([{ expectedAmount: 120000 }]);
    // Pago: R$ 3.200,00 | A Pagar: R$ 1.500,00
    prisma.paymentItem.findMany
      .mockResolvedValueOnce([{ expectedAmount: 320000, paidAmount: 320000 }])
      .mockResolvedValueOnce([{ expectedAmount: 150000 }]);
    // Ajuste manual: +R$ 200,00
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

    // 100000 + 500000 - 320000 + 20000 = 300000 (R$ 3.000,00)
    expect(summary.currentRealBalance).toBe(300000);
    // 300000 + 120000 - 150000 = 270000 (R$ 2.700,00)
    expect(summary.projectedEndOfMonthBalance).toBe(270000);
    expect(summary.lastAdjustment?.adjustedBy.name).toBe('Maria');
  });

  it('adjustBalance grava auditoria do membro que modificou e bloqueia MEMBER no plano Free', async () => {
    // Membro Premium consegue ajustar
    prisma.monthlyBalanceConfig.findUnique.mockResolvedValue({
      openingBalance: 50000,
      rolloverConfirmedAt: new Date(),
    });
    prisma.balanceAdjustment.findMany.mockResolvedValue([]);

    await service.adjustBalance('fam-1', 'member-1', Role.MEMBER, {
      newBalance: 185000,
      year: 2026,
      month: 11,
      notes: 'Saldo real conta corrente',
    });

    expect(planService.assertMemberCanWrite).toHaveBeenCalledWith(
      'fam-1',
      Role.MEMBER,
    );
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

    // No Free, assertMemberCanWrite lança 402
    planService.assertMemberCanWrite.mockRejectedValueOnce(
      new PlanRequiredException('FAMILY_PLAN_EXPIRED' as never, 'Expirado'),
    );
    await expect(
      service.adjustBalance('fam-1', 'member-1', Role.MEMBER, {
        newBalance: 0,
      }),
    ).rejects.toBeInstanceOf(PlanRequiredException);
  });

  it('sinaliza needsRolloverConfirmation quando mês anterior fechou diferente de zero e desativa após confirmação', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-01T14:00:00Z'));

    // Snapshot Dezembro (sem config) -> Snapshot Novembro (openingBalance 250000 -> fechamento 250000)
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

    // Confirmar RESET (zerar saldo)
    prisma.monthlyBalanceConfig.findUnique.mockResolvedValue({
      openingBalance: 0,
      rolloverConfirmedAt: new Date(),
    });
    const afterReset = await service.confirmRollover(
      'fam-1',
      'user-1',
      Role.ADMIN,
      { action: RolloverAction.RESET, year: 2026, month: 12 },
    );

    expect(prisma.monthlyBalanceConfig.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          openingBalance: 0,
          rolloverAction: RolloverAction.RESET,
          rolloverConfirmedById: 'user-1',
        }),
      }),
    );
    expect(afterReset.needsRolloverConfirmation).toBe(false);

    // Exige customBalance quando action === ADJUST
    await expect(
      service.confirmRollover('fam-1', 'user-1', Role.ADMIN, {
        action: RolloverAction.ADJUST,
        year: 2026,
        month: 12,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    jest.useRealTimers();
  });

  it('getHorizon detecta exatamente o dia em que o saldo fica negativo por descasamento de datas', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-11-05T14:00:00Z'));

    // Saldo atual de hoje: R$ 500,00
    prisma.monthlyBalanceConfig.findUnique.mockResolvedValue({
      openingBalance: 50000,
      rolloverConfirmedAt: new Date(),
    });

    // Pending incomes e pending expenses do horizonte:
    // Dia 10/11: conta de R$ 1.200,00 (caixa vai para -R$ 700,00 -> negativo!)
    // Dia 15/11: salário de R$ 3.000,00 (caixa sobe para +R$ 2.300,00)
    prisma.incomeItem.findMany
      .mockResolvedValueOnce([]) // snapshot received
      .mockResolvedValueOnce([]) // snapshot pending
      .mockResolvedValueOnce([
        { dueDate: new Date('2026-11-15T00:00:00Z'), expectedAmount: 300000 },
      ]);
    prisma.paymentItem.findMany
      .mockResolvedValueOnce([]) // snapshot paid
      .mockResolvedValueOnce([]) // snapshot pending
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
