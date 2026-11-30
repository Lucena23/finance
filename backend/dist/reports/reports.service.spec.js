"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const reports_service_1 = require("./reports.service");
describe('ReportsService', () => {
    const familyId = 'fam-reports-1';
    it('deve gerar CSV unificado com ENTRADA e SAÍDA ordenadas por data e isoladas por família', async () => {
        const paymentItemFindMany = jest.fn().mockResolvedValue([
            {
                dueDate: new Date(Date.UTC(2026, 10, 15, 12, 0, 0)),
                expectedAmount: 25000,
                paidAmount: 25000,
                status: client_1.PaymentStatus.PAID,
                paidAt: new Date(Date.UTC(2026, 10, 15, 14, 0, 0)),
                installmentNumber: 1,
                totalInstallments: 1,
                notes: 'Pago via PIX',
                expense: {
                    title: 'Energia Elétrica',
                    type: 'RECURRENT',
                    category: { name: 'Moradia' },
                },
                paidBy: { name: 'Jo' },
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
                totalInstallments: 1,
                notes: 'Salário mensal',
                income: {
                    title: 'Salário',
                    type: 'RECURRENT',
                    category: { name: 'Salário' },
                },
                receivedBy: { name: 'Miria' },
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
        expect(lines[1]).toContain('ENTRADA;2026-11-05;Salário;Salário;RECURRENT;1/1;5000,00;RECEBIDO;5000,00');
        expect(lines[2]).toContain('SAÍDA;2026-11-15;Energia Elétrica;Moradia;RECURRENT;1/1;250,00;PAGO;250,00');
    });
    it('deve gerar PDF analítico contendo receitas e despesas sem falhar na diagramação', async () => {
        const paymentItemFindMany = jest.fn().mockResolvedValue([
            {
                dueDate: new Date(Date.UTC(2026, 10, 10, 12, 0, 0)),
                expectedAmount: 100000,
                paidAmount: 100000,
                status: client_1.PaymentStatus.PAID,
                paidAt: new Date(Date.UTC(2026, 10, 10, 12, 0, 0)),
                notes: null,
                expense: {
                    title: 'Aluguel',
                    description: 'Casa',
                    category: { name: 'Moradia' },
                    createdBy: { name: 'Jo' },
                },
                paidBy: { name: 'Jo' },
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
                    category: { name: 'Salário' },
                },
                receivedBy: { name: 'Miria' },
            },
        ]);
        const prismaMock = {
            paymentItem: { findMany: paymentItemFindMany },
            incomeItem: { findMany: incomeItemFindMany },
        };
        const service = new reports_service_1.ReportsService(prismaMock);
        const doc = await service.generateFinancialReport({ familyAccountId: familyId }, '2026-11-01', '2026-11-30', 'analitico');
        expect(doc).toBeDefined();
        expect(typeof doc.end).toBe('function');
        doc.end();
    });
});
//# sourceMappingURL=reports.service.spec.js.map