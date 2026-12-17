import { IncomeType } from '@prisma/client';
export declare class CreateIncomeDto {
    title: string;
    description?: string;
    type: IncomeType;
    totalAmount: number;
    categoryId: string;
    dueDate: string;
    totalInstallments?: number;
    markAsReceived?: boolean;
}
