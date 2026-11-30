import { IncomeType } from '@prisma/client';
export declare class QueryIncomesDto {
    type?: IncomeType;
    categoryId?: string;
    page?: number;
    limit?: number;
}
