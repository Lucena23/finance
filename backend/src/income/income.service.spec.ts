import { BadRequestException, NotFoundException } from '@nestjs/common';
import {
  CategoryType,
  IncomeRecurrenceStatus,
  IncomeStatus,
  IncomeType,
} from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { IncomeService } from './income.service';

describe('IncomeService — receitas, parcelas, recorrência e recebimentos', () => {
  let service: IncomeService;
  let prisma: {
    $transaction: jest.Mock;
    income: {
      create: jest.Mock;
      findMany: jest.Mock;
      findFirst: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      count: jest.Mock;
    };
    incomeItem: {
      createMany: jest.Mock;
      findMany: jest.Mock;
      findFirst: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
      delete: jest.Mock;
      deleteMany: jest.Mock;
      count: jest.Mock;
    };
    category: { findFirst: jest.Mock };
  };

  beforeEach(() => {
    prisma = {
      $transaction: jest.fn(),
      income: {
        create: jest.fn(),
        findMany: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
      incomeItem: {
        createMany: jest.fn(),
        findMany: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
        delete: jest.fn(),
        deleteMany: jest.fn(),
        count: jest.fn(),
      },
      category: { findFirst: jest.fn() },
    };

    service = new IncomeService(prisma as unknown as PrismaService);
  });

  function mockTransaction(): void {
    prisma.$transaction.mockImplementation(
      async (callback: (tx: typeof prisma) => Promise<unknown>) =>
        callback(prisma),
    );
  }

  function getCreatedItems(): Array<{
    dueDate: Date;
    installmentNumber: number;
    totalInstallments: number;
    expectedAmount: number;
    status: IncomeStatus;
    receivedAmount?: number;
    receivedById?: string;
  }> {
    return prisma.incomeItem.createMany.mock.calls[0][0].data;
  }

  it('rejeita categoria do tipo EXPENSE ao criar receita', async () => {
    prisma.category.findFirst.mockResolvedValue({
      id: 'cat-exp',
      type: CategoryType.EXPENSE,
    });

    await expect(
      service.create('fam-1', 'user-1', {
        title: 'Salário',
        type: IncomeType.SINGLE,
        totalAmount: 500000,
        categoryId: 'cat-exp',
        dueDate: '2026-11-05',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('SINGLE cria 1 IncomeItem PENDING por padrão e RECEIVED quando markAsReceived=true', async () => {
    prisma.category.findFirst.mockResolvedValue({
      id: 'cat-inc',
      type: CategoryType.INCOME,
    });
    mockTransaction();
    prisma.income.create.mockResolvedValue({
      id: 'inc-1',
      title: 'Freelance',
      type: IncomeType.SINGLE,
      totalAmount: 150000,
      statusRecurrence: IncomeRecurrenceStatus.ACTIVE,
    });
    prisma.incomeItem.findMany.mockResolvedValue([]);

    await service.create('fam-1', 'user-1', {
      title: 'Freelance',
      type: IncomeType.SINGLE,
      totalAmount: 150000,
      categoryId: 'cat-inc',
      dueDate: '2026-11-12',
      markAsReceived: true,
    });

    const items = getCreatedItems();
    expect(items).toHaveLength(1);
    expect(items[0].status).toBe(IncomeStatus.RECEIVED);
    expect(items[0].receivedAmount).toBe(150000);
    expect(items[0].receivedById).toBe('user-1');
  });

  it('INSTALLMENT distribui parcelas com aritmética inteira exata e faz clamp de dia 31/01 -> 28/02', async () => {
    prisma.category.findFirst.mockResolvedValue({
      id: 'cat-inc',
      type: CategoryType.INCOME,
    });
    mockTransaction();
    prisma.income.create.mockResolvedValue({
      id: 'inc-2',
      title: 'Venda Equipamento',
      type: IncomeType.INSTALLMENT,
      totalAmount: 10000,
      statusRecurrence: IncomeRecurrenceStatus.ACTIVE,
    });
    prisma.incomeItem.findMany.mockResolvedValue([]);

    await service.create('fam-1', 'user-1', {
      title: 'Venda Equipamento',
      type: IncomeType.INSTALLMENT,
      totalAmount: 10000,
      totalInstallments: 3,
      categoryId: 'cat-inc',
      dueDate: '2026-01-31',
    });

    const items = getCreatedItems();
    expect(items).toHaveLength(3);
    expect(items.map((i) => i.expectedAmount)).toEqual([3333, 3333, 3334]);
    expect(items[1].dueDate.toISOString().slice(0, 10)).toBe('2026-02-28');
  });

  it('RECURRENT gera 12 meses e cancelRecurrence remove apenas itens PENDING', async () => {
    prisma.category.findFirst.mockResolvedValue({
      id: 'cat-inc',
      type: CategoryType.INCOME,
    });
    mockTransaction();
    prisma.income.create.mockResolvedValue({
      id: 'inc-3',
      title: 'Salário Mensal',
      type: IncomeType.RECURRENT,
      totalAmount: 650000,
      statusRecurrence: IncomeRecurrenceStatus.ACTIVE,
    });
    prisma.incomeItem.findMany.mockResolvedValue([]);

    await service.create('fam-1', 'user-1', {
      title: 'Salário Mensal',
      type: IncomeType.RECURRENT,
      totalAmount: 650000,
      categoryId: 'cat-inc',
      dueDate: '2026-11-05',
    });

    const items = getCreatedItems();
    expect(items).toHaveLength(12);
    expect(items[0].totalInstallments).toBe(0);

    prisma.income.findFirst.mockResolvedValue({
      id: 'inc-3',
      type: IncomeType.RECURRENT,
      statusRecurrence: IncomeRecurrenceStatus.ACTIVE,
    });
    prisma.income.update.mockResolvedValue({
      id: 'inc-3',
      statusRecurrence: IncomeRecurrenceStatus.CANCELLED,
    });

    const cancelled = await service.cancelRecurrence('fam-1', 'inc-3');
    expect(cancelled.statusRecurrence).toBe(IncomeRecurrenceStatus.CANCELLED);
    expect(prisma.incomeItem.deleteMany).toHaveBeenCalledWith({
      where: { incomeId: 'inc-3', status: IncomeStatus.PENDING },
    });
  });

  it('update propaga novo totalAmount apenas para IncomeItems PENDING', async () => {
    mockTransaction();
    prisma.income.findFirst.mockResolvedValue({
      id: 'inc-3',
      type: IncomeType.RECURRENT,
      totalAmount: 500000,
    });
    prisma.income.update.mockResolvedValue({
      id: 'inc-3',
      totalAmount: 550000,
    });

    await service.update('fam-1', 'inc-3', { totalAmount: 550000 });

    expect(prisma.incomeItem.updateMany).toHaveBeenCalledWith({
      where: { incomeId: 'inc-3', status: IncomeStatus.PENDING },
      data: { expectedAmount: 550000 },
    });
  });

  it('receive confirma recebimento e undoReceive desfaz para PENDING', async () => {
    prisma.incomeItem.findFirst.mockResolvedValueOnce({
      id: 'item-1',
      status: IncomeStatus.PENDING,
      notes: null,
    });
    prisma.incomeItem.update.mockResolvedValue({
      id: 'item-1',
      status: IncomeStatus.RECEIVED,
      receivedAmount: 420000,
      receivedById: 'user-1',
    });

    const received = await service.receive('fam-1', 'item-1', 'user-1', {
      receivedAmount: 420000,
    });
    expect(received.status).toBe(IncomeStatus.RECEIVED);

    prisma.incomeItem.findFirst.mockResolvedValueOnce({
      id: 'item-1',
      incomeId: 'inc-1',
      status: IncomeStatus.RECEIVED,
      income: { id: 'inc-1', deletedAt: null },
    });
    prisma.incomeItem.update.mockResolvedValue({
      id: 'item-1',
      status: IncomeStatus.PENDING,
      receivedAmount: null,
    });

    const undone = await service.undoReceive('fam-1', 'item-1');
    expect(undone.status).toBe(IncomeStatus.PENDING);
  });

  it('softDelete exclui fisicamente sem RECEIVED e faz soft delete quando há RECEIVED', async () => {
    mockTransaction();
    prisma.income.findFirst.mockResolvedValue({ id: 'inc-10' });
    prisma.incomeItem.count.mockResolvedValueOnce(0);

    await service.softDelete('fam-1', 'inc-10');
    expect(prisma.income.delete).toHaveBeenCalledWith({ where: { id: 'inc-10' } });

    prisma.incomeItem.count.mockResolvedValueOnce(2);
    await service.softDelete('fam-1', 'inc-10');
    expect(prisma.incomeItem.deleteMany).toHaveBeenCalledWith({
      where: { incomeId: 'inc-10', status: IncomeStatus.PENDING },
    });
    expect(prisma.income.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'inc-10' },
        data: expect.objectContaining({ deletedAt: expect.any(Date) }),
      }),
    );
  });

  it('findOne lança 404 quando receita não pertence ao workspace', async () => {
    prisma.income.findFirst.mockResolvedValue(null);
    await expect(service.findOne('fam-1', 'inc-other')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('skipItem e restoreSkippedItem dispensam apenas o item do mês e restauram com auditoria', async () => {
    prisma.incomeItem.findFirst.mockResolvedValueOnce({
      id: 'item-skip-1',
      status: IncomeStatus.PENDING,
    });
    prisma.incomeItem.update.mockResolvedValueOnce({
      id: 'item-skip-1',
      status: IncomeStatus.SKIPPED,
      skippedById: 'user-1',
      skippedReason: 'Mês sem comissão',
    });

    const skipped = await service.skipItem(
      'fam-1',
      'item-skip-1',
      'user-1',
      'Mês sem comissão',
    );
    expect(skipped.status).toBe(IncomeStatus.SKIPPED);

    prisma.incomeItem.findFirst.mockResolvedValueOnce({
      id: 'item-skip-1',
      status: IncomeStatus.SKIPPED,
    });
    prisma.incomeItem.update.mockResolvedValueOnce({
      id: 'item-skip-1',
      status: IncomeStatus.PENDING,
      skippedAt: null,
      skippedById: null,
      skippedReason: null,
    });

    const restored = await service.restoreSkippedItem('fam-1', 'item-skip-1');
    expect(restored.status).toBe(IncomeStatus.PENDING);

    prisma.incomeItem.findFirst.mockResolvedValueOnce({
      id: 'item-paid-1',
      status: IncomeStatus.RECEIVED,
    });
    await expect(
      service.skipItem('fam-1', 'item-paid-1', 'user-1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
