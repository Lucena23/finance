"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportsService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const client_1 = require("@prisma/client");
const PDFDocument = require("pdfkit");
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
let ReportsService = class ReportsService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    formatTypeLabel(type) {
        switch (type) {
            case 'SINGLE':
                return 'Avulsa';
            case 'INSTALLMENT':
                return 'Parcelada';
            case 'RECURRENT':
                return 'Recorrente';
            default:
                return type || 'Avulsa';
        }
    }
    formatInstallmentLabel(type, installmentNumber, totalInstallments) {
        if (type === 'RECURRENT' || totalInstallments === 0) {
            return 'Mensal';
        }
        if (totalInstallments === 1) {
            return 'Única';
        }
        return `${installmentNumber}/${totalInstallments}`;
    }
    formatPercent(ratio) {
        const pct = Number.isFinite(ratio) ? ratio * 100 : 0;
        return `${pct.toFixed(1).replace('.', ',')}%`;
    }
    getMonthRangePairs(startYear, startMonth, endYear, endMonth) {
        const pairs = [];
        let year = startYear;
        let month = startMonth;
        while ((year < endYear || (year === endYear && month <= endMonth)) &&
            pairs.length < 36) {
            pairs.push({ year, month });
            month += 1;
            if (month > 12) {
                month = 1;
                year += 1;
            }
        }
        return pairs;
    }
    async generateFinancialReport(user, startDateStr, endDateStr, type) {
        if (!startDateStr || !endDateStr) {
            throw new common_1.BadRequestException('Datas inicial e final são obrigatórias.');
        }
        const [sy, sm, sd] = startDateStr.split('-').map(Number);
        const startDate = new Date(Date.UTC(sy, sm - 1, sd, 0, 0, 0, 0));
        const [ey, em, ed] = endDateStr.split('-').map(Number);
        const endDate = new Date(Date.UTC(ey, em - 1, ed, 23, 59, 59, 999));
        const familyId = user.familyAccountId;
        const monthPairs = this.getMonthRangePairs(sy, sm, ey, em);
        const [paymentItems, incomeItems, balanceConfigs, balanceAdjustments,] = await Promise.all([
            this.prisma.paymentItem.findMany({
                where: {
                    dueDate: { gte: startDate, lte: endDate },
                    status: { in: [client_1.PaymentStatus.PENDING, client_1.PaymentStatus.PAID] },
                    expense: { familyAccountId: familyId },
                    OR: [
                        { expense: { deletedAt: null } },
                        { status: client_1.PaymentStatus.PAID },
                    ],
                },
                include: {
                    expense: { include: { category: true, createdBy: true } },
                    paidBy: true,
                },
                orderBy: { dueDate: 'asc' },
            }),
            this.prisma.incomeItem.findMany({
                where: {
                    dueDate: { gte: startDate, lte: endDate },
                    status: { in: [client_1.IncomeStatus.PENDING, client_1.IncomeStatus.RECEIVED] },
                    income: { familyAccountId: familyId },
                    OR: [
                        { income: { deletedAt: null } },
                        { status: client_1.IncomeStatus.RECEIVED },
                    ],
                },
                include: {
                    income: { include: { category: true } },
                    receivedBy: true,
                },
                orderBy: { dueDate: 'asc' },
            }),
            this.prisma.monthlyBalanceConfig?.findMany({
                where: {
                    familyAccountId: familyId,
                    ...(monthPairs.length > 0 ? { OR: monthPairs } : {}),
                },
                include: { rolloverConfirmedBy: { select: { name: true } } },
                orderBy: [{ year: 'asc' }, { month: 'asc' }],
            }) ?? Promise.resolve([]),
            this.prisma.balanceAdjustment?.findMany({
                where: {
                    familyAccountId: familyId,
                    ...(monthPairs.length > 0 ? { OR: monthPairs } : {}),
                },
                include: { createdBy: { select: { name: true } } },
                orderBy: { createdAt: 'desc' },
                take: 5,
            }) ?? Promise.resolve([]),
        ]);
        const doc = new PDFDocument({ margin: 0, size: 'A4', bufferPages: true });
        const colors = {
            primary: '#06777F',
            primaryLight: '#E6F2F3',
            dark: '#131517',
            gray: '#6B7280',
            lightGray: '#F3F4F6',
            border: '#E5E7EB',
            danger: '#EF4444',
            success: '#10B981',
            successLight: '#ECFDF5',
            warning: '#F59E0B',
            user1: '#8B5CF6',
            user2: '#EC4899',
            user3: '#3B82F6',
            user4: '#F97316',
        };
        const formatCurrency = (val) => (val / 100).toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL',
        });
        const formatBRDate = (dateStr) => {
            const [y, m, d] = dateStr.split('-');
            return `${d}/${m}/${y}`;
        };
        const margin = 50;
        const contentWidth = 595.28 - margin * 2;
        doc.rect(0, 0, 595.28, 12).fill('#0A262E');
        doc.rect(0, 12, 595.28, 110).fill('#FAFAFA');
        let currentY = 40;
        const fullLogoPath = path.join(process.cwd(), '../frontend/public/logo-full-light.png');
        const fallbackLogoPath = path.join(process.cwd(), '../frontend/public/logo-dark.png');
        if (fs.existsSync(fullLogoPath)) {
            doc.image(fullLogoPath, margin, currentY - 4, { height: 40 });
        }
        else if (fs.existsSync(fallbackLogoPath)) {
            doc.image(fallbackLogoPath, margin, currentY, { height: 28 });
        }
        else {
            doc
                .font('Helvetica-Bold')
                .fontSize(24)
                .fillColor('#0A262E')
                .text('PROSPERAKS', margin, currentY);
        }
        doc
            .font('Helvetica-Bold')
            .fontSize(16)
            .fillColor(colors.dark)
            .text('RELATÓRIO FINANCEIRO', margin, currentY, {
            align: 'right',
            width: contentWidth,
        });
        doc
            .font('Helvetica')
            .fontSize(10)
            .fillColor(colors.gray)
            .text(`Período analisado: ${formatBRDate(startDateStr)} a ${formatBRDate(endDateStr)}`, margin, currentY + 22, { align: 'right', width: contentWidth })
            .text(`Visão: ${type === 'analitico' ? 'Analítica (Detalhada)' : 'Sintética (Resumo Estratégico)'}`, margin, currentY + 36, { align: 'right', width: contentWidth })
            .text(`Emitido em: ${new Date().toLocaleDateString('pt-BR')}`, margin, currentY + 50, { align: 'right', width: contentWidth });
        doc
            .moveTo(0, 122)
            .lineTo(595.28, 122)
            .lineWidth(1)
            .strokeColor(colors.border)
            .stroke();
        currentY = 155;
        const paidList = paymentItems.filter((p) => p.status === client_1.PaymentStatus.PAID);
        const pendingList = paymentItems.filter((p) => p.status === client_1.PaymentStatus.PENDING);
        const totalPaid = paidList.reduce((acc, curr) => acc + (curr.paidAmount || curr.expectedAmount), 0);
        const totalPending = pendingList.reduce((acc, curr) => acc + curr.expectedAmount, 0);
        const grandTotal = totalPaid + totalPending;
        const totalIncomeReceived = incomeItems
            .filter((i) => i.status === client_1.IncomeStatus.RECEIVED)
            .reduce((acc, curr) => acc + (curr.receivedAmount ?? curr.expectedAmount), 0);
        const totalIncomePending = incomeItems
            .filter((i) => i.status === client_1.IncomeStatus.PENDING)
            .reduce((acc, curr) => acc + curr.expectedAmount, 0);
        const totalIncome = totalIncomeReceived + totalIncomePending;
        const netBalance = totalIncome - grandTotal;
        let totalInterest = 0;
        let interestCount = 0;
        let totalDiscount = 0;
        let discountCount = 0;
        for (const item of paidList) {
            const expected = item.expectedAmount ?? 0;
            const paid = item.paidAmount ?? expected;
            const isReadjustment = Boolean(item.notes?.startsWith('[Reajuste:'));
            if (paid > expected && !isReadjustment) {
                totalInterest += paid - expected;
                interestCount += 1;
            }
            else if (paid < expected) {
                totalDiscount += expected - paid;
                discountCount += 1;
            }
        }
        const categoryTotals = {};
        let recurrentTotal = 0;
        let installmentTotal = 0;
        let singleTotal = 0;
        for (const item of paymentItems) {
            const val = item.status === client_1.PaymentStatus.PAID
                ? item.paidAmount || item.expectedAmount
                : item.expectedAmount;
            const catName = item.expense.category.name;
            categoryTotals[catName] = (categoryTotals[catName] || 0) + val;
            if (item.expense.type === 'RECURRENT') {
                recurrentTotal += val;
            }
            else if (item.expense.type === 'INSTALLMENT') {
                installmentTotal += val;
            }
            else {
                singleTotal += val;
            }
        }
        const sortedCategories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
        const incomeCategoryTotals = {};
        for (const item of incomeItems) {
            const val = item.status === client_1.IncomeStatus.RECEIVED
                ? (item.receivedAmount ?? item.expectedAmount)
                : item.expectedAmount;
            const catName = item.income.category.name;
            incomeCategoryTotals[catName] =
                (incomeCategoryTotals[catName] || 0) + val;
        }
        const sortedIncomeCategories = Object.entries(incomeCategoryTotals).sort((a, b) => b[1] - a[1]);
        const cardWidth = (contentWidth - 15) / 2;
        const cardHeight = 58;
        const drawPremiumCard = (x, y, title, value, accentColor, subtitle) => {
            doc
                .roundedRect(x, y, cardWidth, cardHeight, 8)
                .lineWidth(1)
                .strokeColor(colors.border)
                .stroke();
            doc.roundedRect(x, y, cardWidth, cardHeight, 8).fill('#FFFFFF');
            doc.roundedRect(x, y, 6, cardHeight, 6).fill(accentColor);
            doc.rect(x + 3, y, 3, cardHeight).fill(accentColor);
            doc
                .font('Helvetica')
                .fontSize(9.5)
                .fillColor(colors.gray)
                .text(title, x + 16, y + 10);
            doc
                .font('Helvetica-Bold')
                .fontSize(14)
                .fillColor(colors.dark)
                .text(value, x + 16, y + 25);
            if (subtitle) {
                doc
                    .font('Helvetica')
                    .fontSize(7.5)
                    .fillColor(colors.gray)
                    .text(subtitle, x + 16, y + 43);
            }
        };
        const col2X = margin + cardWidth + 15;
        const row2Y = currentY + cardHeight + 12;
        drawPremiumCard(margin, currentY, 'Entradas (Receitas)', formatCurrency(totalIncome), colors.success, `Recebido: ${formatCurrency(totalIncomeReceived)} | A receber: ${formatCurrency(totalIncomePending)}`);
        drawPremiumCard(col2X, currentY, 'Saídas Pagas', formatCurrency(totalPaid), colors.primary, `${paidList.length} pagamento(s) quitado(s)`);
        drawPremiumCard(margin, row2Y, 'Saídas a Pagar', formatCurrency(totalPending), colors.warning, `Total de saídas: ${formatCurrency(grandTotal)}`);
        drawPremiumCard(col2X, row2Y, 'Balanço do Período (Entradas - Saídas)', formatCurrency(netBalance), netBalance >= 0 ? colors.success : colors.danger, netBalance >= 0 ? 'Saldo positivo previsto' : 'Déficit previsto no período');
        currentY += cardHeight * 2 + 30;
        if (currentY > 640) {
            doc.addPage();
            currentY = margin;
        }
        const firstConfig = balanceConfigs[0];
        const hasBalanceInfo = Boolean((firstConfig &&
            (firstConfig.openingBalance !== 0 || firstConfig.rolloverAction)) ||
            balanceAdjustments.length > 0);
        const boxHeight = hasBalanceInfo ? 106 : 78;
        let diagnosticColor = colors.primary;
        let commitmentLine = 'Comprometimento da Renda: cadastre suas receitas no período para ativar o diagnóstico de comprometimento.';
        if (totalIncome > 0) {
            const commitmentRatio = grandTotal / totalIncome;
            const commitmentPct = commitmentRatio * 100;
            let statusText = 'Equilibrado';
            if (commitmentPct <= 70) {
                diagnosticColor = colors.success;
                statusText = 'Equilibrado';
            }
            else if (commitmentPct <= 90) {
                diagnosticColor = colors.warning;
                statusText = 'Atenção — margem reduzida';
            }
            else {
                diagnosticColor = colors.danger;
                statusText = 'Alerta — comprometimento elevado';
            }
            commitmentLine = `Comprometimento da Renda: ${this.formatPercent(commitmentRatio)} (${statusText})`;
        }
        doc
            .roundedRect(margin, currentY, contentWidth, boxHeight, 6)
            .fill('#F8FAFC');
        doc
            .roundedRect(margin, currentY, contentWidth, boxHeight, 6)
            .lineWidth(1)
            .strokeColor(colors.border)
            .stroke();
        doc
            .roundedRect(margin, currentY, 4, boxHeight, 4)
            .fill(diagnosticColor);
        doc.rect(margin + 2, currentY, 2, boxHeight).fill(diagnosticColor);
        doc
            .font('Helvetica-Bold')
            .fontSize(11)
            .fillColor(colors.dark)
            .text('Raio-X Consultivo do Período', margin + 14, currentY + 10);
        doc
            .font('Helvetica-Bold')
            .fontSize(9.5)
            .fillColor(totalIncome > 0 ? diagnosticColor : colors.gray)
            .text(commitmentLine, margin + 14, currentY + 27, {
            width: contentWidth - 28,
        });
        if (grandTotal > 0) {
            doc
                .font('Helvetica')
                .fontSize(9)
                .fillColor(colors.dark)
                .text(`Perfil das Saídas: Recorrentes ${this.formatPercent(recurrentTotal / grandTotal)}  |  Parceladas ${this.formatPercent(installmentTotal / grandTotal)}  |  Avulsas ${this.formatPercent(singleTotal / grandTotal)}`, margin + 14, currentY + 43, { width: contentWidth - 28 });
            if (sortedCategories.length > 0) {
                const [topCatName, topCatVal] = sortedCategories[0];
                doc
                    .font('Helvetica')
                    .fontSize(9)
                    .fillColor(colors.gray)
                    .text(`Maior concentração: ${topCatName} (${this.formatPercent(topCatVal / grandTotal)} — ${formatCurrency(topCatVal)})`, margin + 14, currentY + 58, { width: contentWidth - 28 });
            }
        }
        else {
            doc
                .font('Helvetica')
                .fontSize(9)
                .fillColor(colors.gray)
                .text('Perfil das Saídas: nenhuma despesa registrada no período selecionado.', margin + 14, currentY + 43, { width: contentWidth - 28 });
        }
        if (hasBalanceInfo) {
            const balanceParts = [];
            if (firstConfig && (firstConfig.openingBalance !== 0 || firstConfig.rolloverAction)) {
                const confirmedBy = firstConfig.rolloverConfirmedBy?.name
                    ? ` (virada por ${firstConfig.rolloverConfirmedBy.name})`
                    : '';
                balanceParts.push(`Saldo de abertura: ${formatCurrency(firstConfig.openingBalance)}${confirmedBy}`);
            }
            if (balanceAdjustments.length > 0) {
                const latestAdj = balanceAdjustments[0];
                const sign = latestAdj.deltaAmount >= 0 ? '+' : '';
                const author = latestAdj.createdBy?.name || 'Participante';
                const rawNotes = latestAdj.notes?.trim() || '';
                const notesSuffix = rawNotes
                    ? ` — ${rawNotes.length > 35 ? `${rawNotes.substring(0, 35)}...` : rawNotes}`
                    : '';
                balanceParts.push(`Último ajuste manual: ${sign}${formatCurrency(latestAdj.deltaAmount)} (Saldo ${formatCurrency(latestAdj.newBalance)}) por ${author}${notesSuffix}`);
            }
            doc
                .font('Helvetica')
                .fontSize(8.5)
                .fillColor(colors.primary)
                .text(balanceParts.join('  |  '), margin + 14, currentY + 75, {
                width: contentWidth - 28,
            });
        }
        currentY += boxHeight + 18;
        if (totalInterest > 0 || totalDiscount > 0) {
            if (currentY > 680) {
                doc.addPage();
                currentY = margin;
            }
            doc
                .font('Helvetica-Bold')
                .fontSize(12)
                .fillColor(colors.dark)
                .text('Diagnóstico de Juros, Encargos e Economia', margin, currentY);
            currentY += 18;
            const halfWidth = (contentWidth - 15) / 2;
            doc
                .roundedRect(margin, currentY, halfWidth, 54, 6)
                .lineWidth(1)
                .strokeColor(colors.border)
                .stroke();
            doc
                .roundedRect(margin, currentY, halfWidth, 54, 6)
                .fill(totalInterest > 0 ? '#FEF2F2' : '#F8FAFC');
            doc
                .font('Helvetica-Bold')
                .fontSize(9)
                .fillColor(totalInterest > 0 ? colors.danger : colors.gray)
                .text(totalInterest > 0
                ? `Perda com Juros e Multas (${interestCount} conta${interestCount > 1 ? 's' : ''})`
                : 'Perda com Juros e Multas (0 contas)', margin + 12, currentY + 10);
            doc
                .font('Helvetica-Bold')
                .fontSize(13)
                .fillColor(totalInterest > 0 ? colors.danger : colors.dark)
                .text(totalInterest > 0 ? `+${formatCurrency(totalInterest)}` : 'R$ 0,00', margin + 12, currentY + 28);
            const secondX = margin + halfWidth + 15;
            doc
                .roundedRect(secondX, currentY, halfWidth, 54, 6)
                .lineWidth(1)
                .strokeColor(colors.border)
                .stroke();
            doc
                .roundedRect(secondX, currentY, halfWidth, 54, 6)
                .fill(totalDiscount > 0 ? '#ECFDF5' : '#F8FAFC');
            doc
                .font('Helvetica-Bold')
                .fontSize(9)
                .fillColor(totalDiscount > 0 ? colors.success : colors.gray)
                .text(totalDiscount > 0
                ? `Economia com Descontos (${discountCount} conta${discountCount > 1 ? 's' : ''})`
                : 'Economia com Descontos (0 contas)', secondX + 12, currentY + 10);
            doc
                .font('Helvetica-Bold')
                .fontSize(13)
                .fillColor(totalDiscount > 0 ? colors.success : colors.dark)
                .text(totalDiscount > 0 ? `-${formatCurrency(totalDiscount)}` : 'R$ 0,00', secondX + 12, currentY + 28);
            currentY += 74;
        }
        if (currentY > 700) {
            doc.addPage();
            currentY = margin;
        }
        doc
            .font('Helvetica-Bold')
            .fontSize(14)
            .fillColor(colors.dark)
            .text('Distribuição de Gastos por Categoria', margin, currentY);
        currentY += 25;
        if (sortedCategories.length === 0) {
            doc
                .font('Helvetica')
                .fontSize(10)
                .fillColor(colors.gray)
                .text('Nenhum dado financeiro encontrado neste período.', margin, currentY);
            currentY += 30;
        }
        else {
            for (const [catName, total] of sortedCategories) {
                if (currentY > 700) {
                    doc.addPage();
                    currentY = margin + 20;
                }
                const percentage = grandTotal > 0 ? total / grandTotal : 0;
                const barMaxWidth = contentWidth - 255;
                const barWidth = percentage * barMaxWidth;
                let displayCatName = catName;
                if (displayCatName.length > 18)
                    displayCatName = displayCatName.substring(0, 18) + '...';
                doc
                    .font('Helvetica-Bold')
                    .fontSize(10)
                    .fillColor(colors.dark)
                    .text(displayCatName, margin, currentY + 3);
                doc
                    .roundedRect(margin + 130, currentY + 4, barMaxWidth, 10, 5)
                    .fill(colors.primaryLight);
                if (barWidth > 0) {
                    doc
                        .roundedRect(margin + 130, currentY + 4, Math.max(barWidth, 10), 10, 5)
                        .fill(colors.primary);
                }
                doc
                    .font('Helvetica')
                    .fontSize(9.5)
                    .fillColor(colors.gray)
                    .text(`${formatCurrency(total)} (${this.formatPercent(percentage)})`, margin + 130 + barMaxWidth + 10, currentY + 3, { width: 115, align: 'right' });
                currentY += 28;
            }
        }
        if (sortedIncomeCategories.length > 0) {
            currentY += 10;
            if (currentY > 680) {
                doc.addPage();
                currentY = margin;
            }
            doc
                .font('Helvetica-Bold')
                .fontSize(14)
                .fillColor(colors.dark)
                .text('Origem das Entradas por Categoria', margin, currentY);
            currentY += 25;
            for (const [catName, total] of sortedIncomeCategories) {
                if (currentY > 700) {
                    doc.addPage();
                    currentY = margin + 20;
                }
                const percentage = totalIncome > 0 ? total / totalIncome : 0;
                const barMaxWidth = contentWidth - 255;
                const barWidth = percentage * barMaxWidth;
                let displayCatName = catName;
                if (displayCatName.length > 18)
                    displayCatName = displayCatName.substring(0, 18) + '...';
                doc
                    .font('Helvetica-Bold')
                    .fontSize(10)
                    .fillColor(colors.dark)
                    .text(displayCatName, margin, currentY + 3);
                doc
                    .roundedRect(margin + 130, currentY + 4, barMaxWidth, 10, 5)
                    .fill(colors.successLight);
                if (barWidth > 0) {
                    doc
                        .roundedRect(margin + 130, currentY + 4, Math.max(barWidth, 10), 10, 5)
                        .fill(colors.success);
                }
                doc
                    .font('Helvetica')
                    .fontSize(9.5)
                    .fillColor(colors.gray)
                    .text(`${formatCurrency(total)} (${this.formatPercent(percentage)})`, margin + 130 + barMaxWidth + 10, currentY + 3, { width: 115, align: 'right' });
                currentY += 28;
            }
        }
        if (type === 'analitico') {
            doc.addPage();
            currentY = margin;
            doc
                .font('Helvetica-Bold')
                .fontSize(14)
                .fillColor(colors.dark)
                .text('Divisão de Pagamentos por Participante', margin, currentY);
            currentY += 25;
            const userTotals = {};
            let totalPaidByUsers = 0;
            for (const item of paymentItems) {
                if (item.status === client_1.PaymentStatus.PAID) {
                    const userName = item.paidBy?.name || 'Não Identificado';
                    const val = item.paidAmount || item.expectedAmount;
                    userTotals[userName] = (userTotals[userName] || 0) + val;
                    totalPaidByUsers += val;
                }
            }
            const sortedUsers = Object.entries(userTotals).sort((a, b) => b[1] - a[1]);
            if (sortedUsers.length === 0) {
                doc
                    .font('Helvetica')
                    .fontSize(10)
                    .fillColor(colors.gray)
                    .text('Nenhum pagamento registrado no período.', margin, currentY);
                currentY += 40;
            }
            else {
                const barColors = [
                    colors.primary,
                    colors.user1,
                    colors.user2,
                    colors.user3,
                    colors.user4,
                    colors.warning,
                ];
                doc
                    .roundedRect(margin, currentY, contentWidth, 16, 8)
                    .fill(colors.lightGray);
                let startX = margin;
                for (let i = 0; i < sortedUsers.length; i++) {
                    const [, uTotal] = sortedUsers[i];
                    const pct = uTotal / totalPaidByUsers;
                    const w = pct * contentWidth;
                    if (w > 0) {
                        doc
                            .rect(startX, currentY, w, 16)
                            .fill(barColors[i % barColors.length]);
                        startX += w;
                    }
                }
                doc
                    .roundedRect(margin, currentY, contentWidth, 16, 8)
                    .lineWidth(3)
                    .strokeColor('#FFFFFF')
                    .stroke();
                currentY += 30;
                let legendX = margin;
                let legendY = currentY;
                for (let i = 0; i < sortedUsers.length; i++) {
                    const [uName, uTotal] = sortedUsers[i];
                    const pctStr = this.formatPercent(uTotal / totalPaidByUsers);
                    if (legendX > margin + contentWidth - 120) {
                        legendX = margin;
                        legendY += 20;
                    }
                    doc
                        .circle(legendX + 5, legendY + 5, 5)
                        .fill(barColors[i % barColors.length]);
                    doc
                        .font('Helvetica-Bold')
                        .fontSize(9)
                        .fillColor(colors.dark)
                        .text(`${uName}: `, legendX + 15, legendY + 1, { continued: true });
                    doc
                        .font('Helvetica')
                        .fontSize(9)
                        .fillColor(colors.gray)
                        .text(` ${formatCurrency(uTotal)} (${pctStr})`);
                    legendX += 160;
                }
                currentY = legendY + 40;
            }
            if (currentY > 700) {
                doc.addPage();
                currentY = margin;
            }
            doc
                .font('Helvetica-Bold')
                .fontSize(14)
                .fillColor(colors.dark)
                .text('Detalhamento de Transações', margin, currentY);
            currentY += 25;
            const cols = {
                date: margin,
                desc: margin + 65,
                payer: margin + 180,
                cat: margin + 270,
                status: margin + 345,
                val: margin + 425,
            };
            doc
                .roundedRect(margin, currentY, contentWidth, 26, 4)
                .fill(colors.primary);
            doc
                .font('Helvetica-Bold')
                .fontSize(10)
                .fillColor('#FFFFFF')
                .text('Vencimento', cols.date + 10, currentY + 8)
                .text('Descrição', cols.desc, currentY + 8)
                .text('Participante', cols.payer, currentY + 8)
                .text('Categoria', cols.cat, currentY + 8)
                .text('Status', cols.status, currentY + 8)
                .text('Valor (R$)', cols.val, currentY + 8);
            currentY += 34;
            if (paymentItems.length === 0) {
                doc
                    .font('Helvetica')
                    .fontSize(10)
                    .fillColor(colors.gray)
                    .text('Nenhuma transação encontrada.', margin, currentY + 10, {
                    align: 'center',
                    width: contentWidth,
                });
            }
            for (let i = 0; i < paymentItems.length; i++) {
                const item = paymentItems[i];
                const hasDesc = !!item.expense.description;
                const hasNotes = !!item.notes;
                let extraLines = 0;
                if (hasDesc)
                    extraLines++;
                if (hasNotes)
                    extraLines++;
                const rowHeight = 24 + extraLines * 12;
                if (currentY + rowHeight > 740) {
                    doc.addPage();
                    currentY = margin;
                    doc
                        .roundedRect(margin, currentY, contentWidth, 26, 4)
                        .fill(colors.primary);
                    doc
                        .font('Helvetica-Bold')
                        .fontSize(10)
                        .fillColor('#FFFFFF')
                        .text('Vencimento', cols.date + 10, currentY + 8)
                        .text('Descrição', cols.desc, currentY + 8)
                        .text('Membro / Pagador', cols.payer, currentY + 8)
                        .text('Categoria', cols.cat, currentY + 8)
                        .text('Status', cols.status, currentY + 8)
                        .text('Valor (R$)', cols.val, currentY + 8);
                    currentY += 34;
                }
                if (i % 2 === 0) {
                    doc
                        .rect(margin, currentY - 4, contentWidth, rowHeight)
                        .fill('#F8FAFC');
                }
                const dateStr = item.dueDate.toLocaleDateString('pt-BR', {
                    timeZone: 'UTC',
                });
                let title = item.expense.title;
                if (title.length > 25)
                    title = title.substring(0, 25) + '...';
                let payerName = item.status === client_1.PaymentStatus.PAID && item.paidBy
                    ? item.paidBy.name
                    : '--';
                if (payerName.length > 15)
                    payerName = payerName.substring(0, 15) + '...';
                let catStr = item.expense.category.name;
                if (catStr.length > 13)
                    catStr = catStr.substring(0, 13) + '...';
                let statusText = 'Pendente';
                let statusColor = colors.warning;
                let valStr = formatCurrency(item.expectedAmount);
                if (item.status === client_1.PaymentStatus.PAID) {
                    const paidVal = item.paidAmount || item.expectedAmount;
                    valStr = formatCurrency(paidVal);
                    statusColor = colors.success;
                    if (item.notes?.startsWith('[Pagamento Parcial')) {
                        statusText = 'Pago (Parcial)';
                    }
                    else if (item.notes?.startsWith('[Reajuste:')) {
                        statusText = 'Pago (Reajust.)';
                    }
                    else if (paidVal > item.expectedAmount) {
                        statusText = 'Pago (c/ Juros)';
                        statusColor = colors.danger;
                    }
                    else if (paidVal < item.expectedAmount) {
                        statusText = 'Pago (Desconto)';
                    }
                    else {
                        statusText = 'Pago';
                    }
                }
                else {
                    const isOverdue = item.dueDate.getTime() <
                        new Date(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())).getTime();
                    if (isOverdue) {
                        statusText = item.notes?.startsWith('[Saldo Restante')
                            ? 'Atraso (Saldo)'
                            : 'Atrasado';
                        statusColor = colors.danger;
                    }
                    else if (item.notes?.startsWith('[Saldo Restante')) {
                        statusText = 'Saldo Restante';
                    }
                }
                const textY = currentY + 2;
                doc
                    .font('Helvetica-Bold')
                    .fontSize(9)
                    .fillColor(colors.dark)
                    .text(title, cols.desc, textY);
                let descY = textY + 12;
                if (hasDesc) {
                    let descText = item.expense.description;
                    if (descText.length > 42)
                        descText = descText.substring(0, 42) + '...';
                    doc
                        .font('Helvetica')
                        .fontSize(8)
                        .fillColor(colors.gray)
                        .text(descText, cols.desc, descY);
                    descY += 12;
                }
                if (hasNotes) {
                    let notesText = `Obs: ${item.notes}`;
                    if (notesText.length > 48)
                        notesText = notesText.substring(0, 48) + '...';
                    doc
                        .font('Helvetica-Oblique')
                        .fontSize(8)
                        .fillColor(colors.gray)
                        .text(notesText, cols.desc, descY);
                }
                doc
                    .font('Helvetica')
                    .fontSize(9)
                    .fillColor(colors.dark)
                    .text(dateStr, cols.date + 5, textY)
                    .text(payerName, cols.payer, textY)
                    .text(catStr, cols.cat, textY);
                doc
                    .font('Helvetica-Bold')
                    .fillColor(statusColor)
                    .text(statusText, cols.status, textY);
                doc
                    .font('Helvetica')
                    .fillColor(colors.dark)
                    .text(valStr, cols.val, textY);
                doc
                    .moveTo(margin, currentY + rowHeight - 4)
                    .lineTo(margin + contentWidth, currentY + rowHeight - 4)
                    .lineWidth(0.5)
                    .strokeColor('#F1F5F9')
                    .stroke();
                currentY += rowHeight;
            }
            if (incomeItems.length > 0) {
                currentY += 16;
                if (currentY > 680) {
                    doc.addPage();
                    currentY = margin;
                }
                doc
                    .font('Helvetica-Bold')
                    .fontSize(14)
                    .fillColor(colors.dark)
                    .text('Detalhamento de Entradas (Receitas)', margin, currentY);
                currentY += 22;
                const drawIncomeTableHeader = () => {
                    doc
                        .roundedRect(margin, currentY, contentWidth, 24, 4)
                        .fill(colors.success);
                    doc
                        .font('Helvetica-Bold')
                        .fontSize(9.5)
                        .fillColor('#FFFFFF')
                        .text('Data Prev.', cols.date + 8, currentY + 7)
                        .text('Descrição', cols.desc, currentY + 7)
                        .text('Participante', cols.payer, currentY + 7)
                        .text('Categoria', cols.cat, currentY + 7)
                        .text('Status', cols.status, currentY + 7)
                        .text('Valor (R$)', cols.val, currentY + 7);
                    currentY += 30;
                };
                drawIncomeTableHeader();
                for (let i = 0; i < incomeItems.length; i++) {
                    const item = incomeItems[i];
                    const rowHeight = item.notes ? 32 : 22;
                    if (currentY + rowHeight > 740) {
                        doc.addPage();
                        currentY = margin;
                        drawIncomeTableHeader();
                    }
                    if (i % 2 === 0) {
                        doc
                            .rect(margin, currentY - 3, contentWidth, rowHeight)
                            .fill('#F0FDF4');
                    }
                    const dateStr = item.dueDate.toLocaleDateString('pt-BR', {
                        timeZone: 'UTC',
                    });
                    let title = item.income.title;
                    if (title.length > 25)
                        title = title.substring(0, 25) + '...';
                    let receiverName = item.status === client_1.IncomeStatus.RECEIVED && item.receivedBy
                        ? item.receivedBy.name
                        : '--';
                    if (receiverName.length > 15) {
                        receiverName = receiverName.substring(0, 15) + '...';
                    }
                    let catStr = item.income.category.name;
                    if (catStr.length > 13)
                        catStr = catStr.substring(0, 13) + '...';
                    const isReceived = item.status === client_1.IncomeStatus.RECEIVED;
                    const statusText = isReceived ? 'Recebido' : 'A receber';
                    const statusColor = isReceived ? colors.success : colors.warning;
                    const valCents = isReceived
                        ? (item.receivedAmount ?? item.expectedAmount)
                        : item.expectedAmount;
                    const textY = currentY + 2;
                    doc
                        .font('Helvetica-Bold')
                        .fontSize(9)
                        .fillColor(colors.dark)
                        .text(title, cols.desc, textY);
                    if (item.notes) {
                        let notesStr = `Obs: ${item.notes}`;
                        if (notesStr.length > 48) {
                            notesStr = notesStr.substring(0, 48) + '...';
                        }
                        doc
                            .font('Helvetica-Oblique')
                            .fontSize(7.5)
                            .fillColor(colors.gray)
                            .text(notesStr, cols.desc, textY + 11);
                    }
                    doc
                        .font('Helvetica')
                        .fontSize(9)
                        .fillColor(colors.dark)
                        .text(dateStr, cols.date + 5, textY)
                        .text(receiverName, cols.payer, textY)
                        .text(catStr, cols.cat, textY);
                    doc
                        .font('Helvetica-Bold')
                        .fillColor(statusColor)
                        .text(statusText, cols.status, textY);
                    doc
                        .font('Helvetica-Bold')
                        .fillColor(colors.success)
                        .text(`+${formatCurrency(valCents)}`, cols.val, textY);
                    doc
                        .moveTo(margin, currentY + rowHeight - 4)
                        .lineTo(margin + contentWidth, currentY + rowHeight - 4)
                        .lineWidth(0.5)
                        .strokeColor('#E2E8F0')
                        .stroke();
                    currentY += rowHeight;
                }
            }
        }
        const pages = doc.bufferedPageRange();
        for (let i = 0; i < pages.count; i++) {
            doc.switchToPage(i);
            const footerY = 800;
            doc
                .moveTo(margin, footerY - 10)
                .lineTo(margin + contentWidth, footerY - 10)
                .lineWidth(1)
                .strokeColor(colors.border)
                .stroke();
            doc
                .font('Helvetica')
                .fontSize(8)
                .fillColor(colors.gray)
                .text(`PROSPERAKS (by Aksurim Software) — Documento de uso restrito e pessoal`, margin, footerY, { align: 'left' });
            doc
                .font('Helvetica-Bold')
                .text(`Página ${i + 1} de ${pages.count}`, margin, footerY, {
                align: 'right',
                width: contentWidth,
            });
        }
        return doc;
    }
    async generateCsvExport(familyAccountId, startDateStr, endDateStr) {
        const dueDateFilter = (() => {
            if (startDateStr && endDateStr) {
                const [sy, sm, sd] = startDateStr.split('-').map(Number);
                const [ey, em, ed] = endDateStr.split('-').map(Number);
                if (!isNaN(sy) && !isNaN(ey)) {
                    return {
                        gte: new Date(Date.UTC(sy, sm - 1, sd, 0, 0, 0, 0)),
                        lte: new Date(Date.UTC(ey, em - 1, ed, 23, 59, 59, 999)),
                    };
                }
            }
            return undefined;
        })();
        const [expenseItems, incomeItems] = await Promise.all([
            this.prisma.paymentItem.findMany({
                where: {
                    status: { in: [client_1.PaymentStatus.PENDING, client_1.PaymentStatus.PAID] },
                    expense: { familyAccountId },
                    OR: [
                        { expense: { deletedAt: null } },
                        { status: client_1.PaymentStatus.PAID },
                    ],
                    ...(dueDateFilter ? { dueDate: dueDateFilter } : {}),
                },
                include: {
                    expense: {
                        select: {
                            title: true,
                            type: true,
                            category: { select: { name: true } },
                        },
                    },
                    paidBy: { select: { name: true } },
                },
                orderBy: { dueDate: 'asc' },
            }),
            this.prisma.incomeItem.findMany({
                where: {
                    status: { in: [client_1.IncomeStatus.PENDING, client_1.IncomeStatus.RECEIVED] },
                    income: { familyAccountId },
                    OR: [
                        { income: { deletedAt: null } },
                        { status: client_1.IncomeStatus.RECEIVED },
                    ],
                    ...(dueDateFilter ? { dueDate: dueDateFilter } : {}),
                },
                include: {
                    income: {
                        select: {
                            title: true,
                            type: true,
                            category: { select: { name: true } },
                        },
                    },
                    receivedBy: { select: { name: true } },
                },
                orderBy: { dueDate: 'asc' },
            }),
        ]);
        const escapeCsv = (val) => {
            const str = val === null || val === undefined ? '' : String(val);
            if (str.includes(';') || str.includes('"') || str.includes('\n')) {
                return `"${str.replace(/"/g, '""')}"`;
            }
            return str;
        };
        const header = [
            'Fluxo',
            'Data Vencimento',
            'Descrição',
            'Categoria',
            'Tipo',
            'Parcela',
            'Valor Previsto (R$)',
            'Status',
            'Valor Efetivo (R$)',
            'Diferença / Juros / Desconto (R$)',
            'Data Efetivação',
            'Responsável',
            'Observações',
        ].join(';');
        const unifiedRows = [];
        for (const item of expenseItems) {
            const dueStr = item.dueDate.toISOString().slice(0, 10);
            const paidAtStr = item.paidAt
                ? item.paidAt.toISOString().slice(0, 10)
                : '';
            const expectedBrl = (item.expectedAmount / 100)
                .toFixed(2)
                .replace('.', ',');
            const paidBrl = item.paidAmount !== null && item.paidAmount !== undefined
                ? (item.paidAmount / 100).toFixed(2).replace('.', ',')
                : '';
            const diffCents = item.status === client_1.PaymentStatus.PAID && item.paidAmount !== null
                ? item.paidAmount - item.expectedAmount
                : 0;
            const diffBrl = diffCents !== 0
                ? (diffCents / 100).toFixed(2).replace('.', ',')
                : '0,00';
            const installmentStr = this.formatInstallmentLabel(item.expense.type, item.installmentNumber, item.totalInstallments);
            unifiedRows.push({
                sortDate: dueStr,
                line: [
                    escapeCsv('SAÍDA'),
                    escapeCsv(dueStr),
                    escapeCsv(item.expense.title),
                    escapeCsv(item.expense.category.name),
                    escapeCsv(this.formatTypeLabel(item.expense.type)),
                    escapeCsv(installmentStr),
                    escapeCsv(expectedBrl),
                    escapeCsv(item.status === client_1.PaymentStatus.PAID ? 'PAGO' : 'PENDENTE'),
                    escapeCsv(paidBrl),
                    escapeCsv(diffBrl),
                    escapeCsv(paidAtStr),
                    escapeCsv(item.paidBy?.name ?? ''),
                    escapeCsv(item.notes ?? ''),
                ].join(';'),
            });
        }
        for (const item of incomeItems) {
            const dueStr = item.dueDate.toISOString().slice(0, 10);
            const receivedAtStr = item.receivedAt
                ? item.receivedAt.toISOString().slice(0, 10)
                : '';
            const expectedBrl = (item.expectedAmount / 100)
                .toFixed(2)
                .replace('.', ',');
            const receivedBrl = item.receivedAmount !== null && item.receivedAmount !== undefined
                ? (item.receivedAmount / 100).toFixed(2).replace('.', ',')
                : '';
            const diffCents = item.status === client_1.IncomeStatus.RECEIVED && item.receivedAmount !== null
                ? item.receivedAmount - item.expectedAmount
                : 0;
            const diffBrl = diffCents !== 0
                ? (diffCents / 100).toFixed(2).replace('.', ',')
                : '0,00';
            const installmentStr = this.formatInstallmentLabel(item.income.type, item.installmentNumber, item.totalInstallments);
            unifiedRows.push({
                sortDate: dueStr,
                line: [
                    escapeCsv('ENTRADA'),
                    escapeCsv(dueStr),
                    escapeCsv(item.income.title),
                    escapeCsv(item.income.category.name),
                    escapeCsv(this.formatTypeLabel(item.income.type)),
                    escapeCsv(installmentStr),
                    escapeCsv(expectedBrl),
                    escapeCsv(item.status === client_1.IncomeStatus.RECEIVED ? 'RECEBIDO' : 'PENDENTE'),
                    escapeCsv(receivedBrl),
                    escapeCsv(diffBrl),
                    escapeCsv(receivedAtStr),
                    escapeCsv(item.receivedBy?.name ?? ''),
                    escapeCsv(item.notes ?? ''),
                ].join(';'),
            });
        }
        unifiedRows.sort((a, b) => a.sortDate.localeCompare(b.sortDate));
        return '\uFEFF' + [header, ...unifiedRows.map((r) => r.line)].join('\r\n');
    }
};
exports.ReportsService = ReportsService;
exports.ReportsService = ReportsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ReportsService);
//# sourceMappingURL=reports.service.js.map