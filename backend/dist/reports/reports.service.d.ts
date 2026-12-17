import { PrismaService } from '../prisma/prisma.service';
export declare class ReportsService {
    private prisma;
    constructor(prisma: PrismaService);
    private formatTypeLabel;
    private formatInstallmentLabel;
    private formatPercent;
    private getMonthRangePairs;
    generateFinancialReport(user: any, startDateStr: string, endDateStr: string, type: 'sintetico' | 'analitico'): Promise<PDFKit.PDFDocument>;
    generateCsvExport(familyAccountId: string, startDateStr?: string, endDateStr?: string): Promise<string>;
}
