"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const income_service_1 = require("./income.service");
describe('IncomeService — receitas, parcelas, recorrência e recebimentos', () => {
    let service;
    let prisma;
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
        service = new income_service_1.IncomeService(prisma);
    });
    function mockTransaction() {
        prisma.$transaction.mockImplementation(async (callback) => callback(prisma));
    }
    function getCreatedItems() {
        return prisma.incomeItem.createMany.mock.calls[0][0].data;
    }
    it('rejeita categoria do tipo EXPENSE ao criar receita', async () => {
        prisma.category.findFirst.mockResolvedValue({
            id: 'cat-exp',
            type: client_1.CategoryType.EXPENSE,
        });
        await expect(service.create('fam-1', 'user-1', {
            title: 'Salário',
            type: client_1.IncomeType.SINGLE,
            totalAmount: 500000,
            categoryId: 'cat-exp',
            dueDate: '2026-11-05',
        })).rejects.toBeInstanceOf(common_1.BadRequestException);
    });
    it('SINGLE cria 1 IncomeItem PENDING por padrão e RECEIVED quando markAsReceived=true', async () => {
        prisma.category.findFirst.mockResolvedValue({
            id: 'cat-inc',
            type: client_1.CategoryType.INCOME,
        });
        mockTransaction();
        prisma.income.create.mockResolvedValue({
            id: 'inc-1',
            title: 'Freelance',
            type: client_1.IncomeType.SINGLE,
            totalAmount: 150000,
            statusRecurrence: client_1.IncomeRecurrenceStatus.ACTIVE,
        });
        prisma.incomeItem.findMany.mockResolvedValue([]);
        await service.create('fam-1', 'user-1', {
            title: 'Freelance',
            type: client_1.IncomeType.SINGLE,
            totalAmount: 150000,
            categoryId: 'cat-inc',
            dueDate: '2026-11-12',
            markAsReceived: true,
        });
        const items = getCreatedItems();
        expect(items).toHaveLength(1);
        expect(items[0].status).toBe(client_1.IncomeStatus.RECEIVED);
        expect(items[0].receivedAmount).toBe(150000);
        expect(items[0].receivedById).toBe('user-1');
    });
    it('INSTALLMENT distribui parcelas com aritmética inteira exata e faz clamp de dia 31/01 -> 28/02', async () => {
        prisma.category.findFirst.mockResolvedValue({
            id: 'cat-inc',
            type: client_1.CategoryType.INCOME,
        });
        mockTransaction();
        prisma.income.create.mockResolvedValue({
            id: 'inc-2',
            title: 'Venda Equipamento',
            type: client_1.IncomeType.INSTALLMENT,
            totalAmount: 10000,
            statusRecurrence: client_1.IncomeRecurrenceStatus.ACTIVE,
        });
        prisma.incomeItem.findMany.mockResolvedValue([]);
        await service.create('fam-1', 'user-1', {
            title: 'Venda Equipamento',
            type: client_1.IncomeType.INSTALLMENT,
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
            type: client_1.CategoryType.INCOME,
        });
        mockTransaction();
        prisma.income.create.mockResolvedValue({
            id: 'inc-3',
            title: 'Salário Mensal',
            type: client_1.IncomeType.RECURRENT,
            totalAmount: 650000,
            statusRecurrence: client_1.IncomeRecurrenceStatus.ACTIVE,
        });
        prisma.incomeItem.findMany.mockResolvedValue([]);
        await service.create('fam-1', 'user-1', {
            title: 'Salário Mensal',
            type: client_1.IncomeType.RECURRENT,
            totalAmount: 650000,
            categoryId: 'cat-inc',
            dueDate: '2026-11-05',
        });
        const items = getCreatedItems();
        expect(items).toHaveLength(12);
        expect(items[0].totalInstallments).toBe(0);
        prisma.income.findFirst.mockResolvedValue({
            id: 'inc-3',
            type: client_1.IncomeType.RECURRENT,
            statusRecurrence: client_1.IncomeRecurrenceStatus.ACTIVE,
        });
        prisma.income.update.mockResolvedValue({
            id: 'inc-3',
            statusRecurrence: client_1.IncomeRecurrenceStatus.CANCELLED,
        });
        const cancelled = await service.cancelRecurrence('fam-1', 'inc-3');
        expect(cancelled.statusRecurrence).toBe(client_1.IncomeRecurrenceStatus.CANCELLED);
        expect(prisma.incomeItem.deleteMany).toHaveBeenCalledWith({
            where: { incomeId: 'inc-3', status: client_1.IncomeStatus.PENDING },
        });
    });
    it('update propaga novo totalAmount apenas para IncomeItems PENDING', async () => {
        mockTransaction();
        prisma.income.findFirst.mockResolvedValue({
            id: 'inc-3',
            type: client_1.IncomeType.RECURRENT,
            totalAmount: 500000,
        });
        prisma.income.update.mockResolvedValue({
            id: 'inc-3',
            totalAmount: 550000,
        });
        await service.update('fam-1', 'inc-3', { totalAmount: 550000 });
        expect(prisma.incomeItem.updateMany).toHaveBeenCalledWith({
            where: { incomeId: 'inc-3', status: client_1.IncomeStatus.PENDING },
            data: { expectedAmount: 550000 },
        });
    });
    it('receive confirma recebimento e undoReceive desfaz para PENDING', async () => {
        prisma.incomeItem.findFirst.mockResolvedValueOnce({
            id: 'item-1',
            status: client_1.IncomeStatus.PENDING,
            notes: null,
        });
        prisma.incomeItem.update.mockResolvedValue({
            id: 'item-1',
            status: client_1.IncomeStatus.RECEIVED,
            receivedAmount: 420000,
            receivedById: 'user-1',
        });
        const received = await service.receive('fam-1', 'item-1', 'user-1', {
            receivedAmount: 420000,
        });
        expect(received.status).toBe(client_1.IncomeStatus.RECEIVED);
        prisma.incomeItem.findFirst.mockResolvedValueOnce({
            id: 'item-1',
            incomeId: 'inc-1',
            status: client_1.IncomeStatus.RECEIVED,
            income: { id: 'inc-1', deletedAt: null },
        });
        prisma.incomeItem.update.mockResolvedValue({
            id: 'item-1',
            status: client_1.IncomeStatus.PENDING,
            receivedAmount: null,
        });
        const undone = await service.undoReceive('fam-1', 'item-1');
        expect(undone.status).toBe(client_1.IncomeStatus.PENDING);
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
            where: { incomeId: 'inc-10', status: client_1.IncomeStatus.PENDING },
        });
        expect(prisma.income.update).toHaveBeenCalledWith(expect.objectContaining({
            where: { id: 'inc-10' },
            data: expect.objectContaining({ deletedAt: expect.any(Date) }),
        }));
    });
    it('findOne lança 404 quando receita não pertence ao workspace', async () => {
        prisma.income.findFirst.mockResolvedValue(null);
        await expect(service.findOne('fam-1', 'inc-other')).rejects.toBeInstanceOf(common_1.NotFoundException);
    });
    it('skipItem e restoreSkippedItem dispensam apenas o item do mês e restauram com auditoria', async () => {
        prisma.incomeItem.findFirst.mockResolvedValueOnce({
            id: 'item-skip-1',
            status: client_1.IncomeStatus.PENDING,
        });
        prisma.incomeItem.update.mockResolvedValueOnce({
            id: 'item-skip-1',
            status: client_1.IncomeStatus.SKIPPED,
            skippedById: 'user-1',
            skippedReason: 'Mês sem comissão',
        });
        const skipped = await service.skipItem('fam-1', 'item-skip-1', 'user-1', 'Mês sem comissão');
        expect(skipped.status).toBe(client_1.IncomeStatus.SKIPPED);
        prisma.incomeItem.findFirst.mockResolvedValueOnce({
            id: 'item-skip-1',
            status: client_1.IncomeStatus.SKIPPED,
        });
        prisma.incomeItem.update.mockResolvedValueOnce({
            id: 'item-skip-1',
            status: client_1.IncomeStatus.PENDING,
            skippedAt: null,
            skippedById: null,
            skippedReason: null,
        });
        const restored = await service.restoreSkippedItem('fam-1', 'item-skip-1');
        expect(restored.status).toBe(client_1.IncomeStatus.PENDING);
        prisma.incomeItem.findFirst.mockResolvedValueOnce({
            id: 'item-paid-1',
            status: client_1.IncomeStatus.RECEIVED,
        });
        await expect(service.skipItem('fam-1', 'item-paid-1', 'user-1')).rejects.toBeInstanceOf(common_1.BadRequestException);
    });
});
//# sourceMappingURL=income.service.spec.js.map