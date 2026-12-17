import { Income, IncomeItem, IncomeType, Role } from '@prisma/client';
import { PlanService } from '../plan/plan.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateIncomeDto } from './dto/create-income.dto';
import { QueryIncomeItemsDto } from './dto/query-income-items.dto';
import { QueryIncomesDto } from './dto/query-incomes.dto';
import { ReceiveIncomeItemDto } from './dto/receive-income-item.dto';
import { UpdateIncomeItemDto } from './dto/update-income-item.dto';
import { UpdateIncomeDto } from './dto/update-income.dto';
export type IncomeWithItems = Income & {
    incomeItems: IncomeItem[];
};
export interface PaginatedIncomes {
    data: Income[];
    total: number;
    page: number;
}
export type IncomeItemWithDetails = IncomeItem & {
    income: {
        title: string;
        categoryId: string;
        type: IncomeType;
        category: {
            id: string;
            name: string;
            color: string;
            icon: string;
        };
    };
    receivedBy: {
        id: string;
        name: string;
        initials: string;
        avatarColor: string;
    } | null;
    skippedBy?: {
        id: string;
        name: string;
        initials: string;
        avatarColor: string;
    } | null;
};
export interface MonthlyIncomeItems {
    pending: IncomeItemWithDetails[];
    received: IncomeItemWithDetails[];
    skipped: IncomeItemWithDetails[];
}
export declare class IncomeService {
    private readonly prisma;
    private readonly planService?;
    private static readonly RECURRENT_PROJECTION_MONTHS;
    constructor(prisma: PrismaService, planService?: PlanService | undefined);
    findAll(familyAccountId: string, query: QueryIncomesDto): Promise<PaginatedIncomes>;
    findOne(familyAccountId: string, id: string): Promise<IncomeWithItems>;
    create(familyAccountId: string, createdById: string, dto: CreateIncomeDto, userRole?: Role): Promise<IncomeWithItems>;
    update(familyAccountId: string, id: string, dto: UpdateIncomeDto, userRole?: Role): Promise<Income>;
    softDelete(familyAccountId: string, id: string, userRole?: Role): Promise<void>;
    cancelRecurrence(familyAccountId: string, id: string, userRole?: Role): Promise<Income>;
    getMonthItems(familyAccountId: string, query: QueryIncomeItemsDto): Promise<MonthlyIncomeItems>;
    receive(familyAccountId: string, id: string, receivedById: string, dto: ReceiveIncomeItemDto, userRole?: Role): Promise<IncomeItemWithDetails>;
    undoReceive(familyAccountId: string, id: string, userRole?: Role): Promise<IncomeItem>;
    updateItem(familyAccountId: string, id: string, dto: UpdateIncomeItemDto, userRole?: Role): Promise<IncomeItem>;
    skipItem(familyAccountId: string, id: string, skippedById: string, reason?: string, userRole?: Role): Promise<IncomeItem>;
    restoreSkippedItem(familyAccountId: string, id: string, userRole?: Role): Promise<IncomeItem>;
    private buildIncomeItems;
    private assertIncomeCategoryInScope;
    private findOneOrFail;
    private findItemInScope;
    private resolveReferencePeriod;
    private parseDateOnly;
    private parseDateTime;
    private addMonths;
    private endOfDay;
}
