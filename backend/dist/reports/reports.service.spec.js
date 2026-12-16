"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const reports_service_1 = require("./reports.service");
describe('ReportsService', () => {
    const familyId = 'fam-reports-1';
    it('deve gerar CSV unificado com rótulos em pt-BR (Recorrente/Avulsa/Parcelada e Mensal/Única) e isolamento por família', async () => {
        const paymentItemFindMany = jest.fn().mockResolvedValue([
            {
                dueDate: new Date(Date.UTC(2026, 10, 15, 12, 0, 0)),
                expectedAmount: 25000,
                paidAmount: 25000,
                status: client_1.PaymentStatus.PAID,
                paidAt: new Date(Date.UTC(2026, 10, 15, 14, 0, 0)),
                installmentNumber: 1,
                totalInstallments: 0,
                notes: 'Pago via PIX',
                expense: {
                    title: 'Energia Elétrica',
                    type: 'RECURRENT',
                    category: { name: 'Moradia' },
                },
                paidBy: { name: 'Jo' },
            },
            {
                dueDate: new Date(Date.UTC(2026, 10, 20, 12, 0, 0)),
                expectedAmount: 18000,
                paidAmount: null,
                status: client_1.PaymentStatus.PENDING,
                paidAt: null,
                installmentNumber: 2,
                totalInstallments: 4,
                notes: null,
                expense: {
                    title: 'Perfume',
                    type: 'INSTALLMENT',
                    category: { name: 'Pessoal' },
                },
                paidBy: null,
            },
        ]);
        const incomeItemFindMany = jest.fn().mockResolvedValue([
            {
                dueDate: new Date(Date.UTC(2026, 10, 5, 12, 0, 0)),
                expectedAmount: 500000,
                receivedAmount: 500000,
                status: client_1.IncomeStatus.RECEIVED,
                receivedAt: new Date(Date.UTC(2026, 10, 5, 10, 0, 0)),
                installmentNumber: 1,
                totalInstallments: 0,
                notes: 'Salário mensal',
                income: {
                    title: 'Salário',
                    type: 'RECURRENT',
                    category: { name: 'Salário' },
                },
                receivedBy: { name: 'Miria' },
            },
            {
                dueDate: new Date(Date.UTC(2026, 10, 10, 12, 0, 0)),
                expectedAmount: 80000,
                receivedAmount: null,
                status: client_1.IncomeStatus.PENDING,
                receivedAt: null,
                installmentNumber: 1,
                totalInstallments: 1,
                notes: null,
                income: {
                    title: 'Freelance Site',
                    type: 'SINGLE',
                    category: { name: 'Freelance' },
                },
                receivedBy: null,
            },
        ]);
        const prismaMock = {
            paymentItem: { findMany: paymentItemFindMany },
            incomeItem: { findMany: incomeItemFindMany },
        };
        const service = new reports_service_1.ReportsService(prismaMock);
        const csv = await service.generateCsvExport(familyId, '2026-11-01', '2026-11-30');
        expect(paymentItemFindMany).toHaveBeenCalledWith(expect.objectContaining({
            where: expect.objectContaining({
                expense: { familyAccountId: familyId },
            }),
        }));
        expect(incomeItemFindMany).toHaveBeenCalledWith(expect.objectContaining({
            where: expect.objectContaining({
                income: { familyAccountId: familyId },
            }),
        }));
        const lines = csv.replace(/^\uFEFF/, '').split('\r\n');
        expect(lines[0]).toContain('Fluxo;Data Vencimento;Descrição');
        expect(lines[1]).toContain('ENTRADA;2026-11-05;Salário;Salário;Recorrente;Mensal;5000,00;RECEBIDO;5000,00');
        expect(lines[2]).toContain('ENTRADA;2026-11-10;Freelance Site;Freelance;Avulsa;Única;800,00;PENDENTE');
        expect(lines[3]).toContain('SAÍDA;2026-11-15;Energia Elétrica;Moradia;Recorrente;Mensal;250,00;PAGO;250,00');
        expect(lines[4]).toContain('SAÍDA;2026-11-20;Perfume;Pessoal;Parcelada;2/4;180,00;PENDENTE');
        expect(csv).not.toContain('RECURRENT');
        expect(csv).not.toContain('SINGLE');
        expect(csv).not.toContain('INSTALLMENT');
        expect(csv).not.toContain(';1/0;');
    });
    it('deve gerar PDF analítico e sintético com Raio-X consultivo, origem das receitas e auditoria de saldo sem falhar', async () => {
        const paymentItemFindMany = jest.fn().mockResolvedValue([
            {
                dueDate: new Date(Date.UTC(2026, 10, 10, 12, 0, 0)),
                expectedAmount: 100000,
                paidAmount: 105000,
                status: client_1.PaymentStatus.PAID,
                paidAt: new Date(Date.UTC(2026, 10, 10, 12, 0, 0)),
                notes: null,
                expense: {
                    title: 'Aluguel',
                    description: 'Casa',
                    type: 'RECURRENT',
                    category: { name: 'Moradia' },
                    createdBy: { name: 'Jo' },
                },
                paidBy: { name: 'Jo' },
            },
            {
                dueDate: new Date(Date.UTC(2026, 10, 18, 12, 0, 0)),
                expectedAmount: 50000,
                paidAmount: 45000,
                status: client_1.PaymentStatus.PAID,
                paidAt: new Date(Date.UTC(2026, 10, 18, 12, 0, 0)),
                notes: 'Pago com desconto',
                expense: {
                    title: 'Curso',
                    description: null,
                    type: 'INSTALLMENT',
                    category: { name: 'Educação' },
                    createdBy: { name: 'Miria' },
                },
                paidBy: { name: 'Miria' },
            },
        ]);
        const incomeItemFindMany = jest.fn().mockResolvedValue([
            {
                dueDate: new Date(Date.UTC(2026, 10, 5, 12, 0, 0)),
                expectedAmount: 300000,
                receivedAmount: 300000,
                status: client_1.IncomeStatus.RECEIVED,
                receivedAt: new Date(Date.UTC(2026, 10, 5, 12, 0, 0)),
                notes: 'Folha',
                income: {
                    title: 'Salário',
                    type: 'RECURRENT',
                    category: { name: 'Salário' },
                },
                receivedBy: { name: 'Miria' },
            },
        ]);
        const monthlyBalanceConfigFindMany = jest.fn().mockResolvedValue([
            {
                year: 2026,
                month: 11,
                openingBalance: 120000,
                rolloverAction: 'CARRY_OVER',
                rolloverConfirmedBy: { name: 'Miria' },
            },
        ]);
        const balanceAdjustmentFindMany = jest.fn().mockResolvedValue([
            {
                deltaAmount: 15000,
                newBalance: 135000,
                notes: 'Conferência extrato conta conjunta',
                createdBy: { name: 'Miria' },
            },
        ]);
        const prismaMock = {
            paymentItem: { findMany: paymentItemFindMany },
            incomeItem: { findMany: incomeItemFindMany },
            monthlyBalanceConfig: { findMany: monthlyBalanceConfigFindMany },
            balanceAdjustment: { findMany: balanceAdjustmentFindMany },
        };
        const service = new reports_service_1.ReportsService(prismaMock);
        const analyticalDoc = await service.generateFinancialReport({ familyAccountId: familyId }, '2026-11-01', '2026-11-30', 'analitico');
        const syntheticDoc = await service.generateFinancialReport({ familyAccountId: familyId }, '2026-11-01', '2026-11-30', 'sintetico');
        expect(analyticalDoc).toBeDefined();
        expect(typeof analyticalDoc.end).toBe('function');
        expect(syntheticDoc).toBeDefined();
        expect(typeof syntheticDoc.end).toBe('function');
        expect(monthlyBalanceConfigFindMany).toHaveBeenCalledWith(expect.objectContaining({
            where: expect.objectContaining({ familyAccountId: familyId }),
        }));
        expect(balanceAdjustmentFindMany).toHaveBeenCalledWith(expect.objectContaining({
            where: expect.objectContaining({ familyAccountId: familyId }),
        }));
        analyticalDoc.end();
        syntheticDoc.end();
    });
});
//# sourceMappingURL=reports.service.spec.js.map