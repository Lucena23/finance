import { Role } from '@prisma/client';
import { PlanService } from '../plan/plan.service';
import { PrismaService } from '../prisma/prisma.service';
import { AdjustBalanceDto } from './dto/adjust-balance.dto';
import { ConfirmRolloverDto } from './dto/confirm-rollover.dto';
import { QueryBalanceDto } from './dto/query-balance.dto';
import { QueryHorizonDto } from './dto/query-horizon.dto';
export interface BalanceAdjustmentInfo {
    id: string;
    previousBalance: number;
    newBalance: number;
    deltaAmount: number;
    notes: string | null;
    createdAt: string;
    adjustedBy: {
        id: string;
        name: string;
        initials: string;
        avatarColor: string;
    };
}
export interface BalanceSummary {
    year: number;
    month: number;
    openingBalance: number;
    totalReceivedMonth: number;
    totalPendingIncomeMonth: number;
    totalPaidMonth: number;
    totalPendingExpenseMonth: number;
    totalAdjustmentsMonth: number;
    currentRealBalance: number;
    projectedEndOfMonthBalance: number;
    needsRolloverConfirmation: boolean;
    previousPeriod: {
        month: number;
        year: number;
    } | null;
    previousMonthClosingBalance: number;
    lastAdjustment: BalanceAdjustmentInfo | null;
}
export interface HorizonDayCell {
    day: number;
    date: string;
    dayIncome: number;
    dayExpense: number;
    projectedBalance: number;
    isNegative: boolean;
    isPast: boolean;
    isToday: boolean;
}
export interface HorizonMonthColumn {
    year: number;
    month: number;
    days: HorizonDayCell[];
}
export interface BalanceHorizonResponse {
    startingBalance: number;
    generatedAt: string;
    firstNegativeDate: string | null;
    lowestProjectedBalance: number;
    months: HorizonMonthColumn[];
}
interface MonthSnapshot {
    openingBalance: number;
    totalReceivedMonth: number;
    totalPendingIncomeMonth: number;
    totalPaidMonth: number;
    totalPendingExpenseMonth: number;
    totalAdjustmentsMonth: number;
    currentRealBalance: number;
    projectedEndOfMonthBalance: number;
    rolloverConfirmedAt: Date | null;
    lastAdjustment: BalanceAdjustmentInfo | null;
}
export declare class BalanceService {
    private readonly prisma;
    private readonly planService?;
    constructor(prisma: PrismaService, planService?: PlanService | undefined);
    getSummary(familyAccountId: string, query: QueryBalanceDto): Promise<BalanceSummary>;
    adjustBalance(familyAccountId: string, userId: string, userRole: Role, dto: AdjustBalanceDto): Promise<BalanceSummary>;
    confirmRollover(familyAccountId: string, userId: string, userRole: Role, dto: ConfirmRolloverDto): Promise<BalanceSummary>;
    getHorizon(familyAccountId: string, query: QueryHorizonDto): Promise<BalanceHorizonResponse>;
    computeMonthSnapshot(familyAccountId: string, year: number, month: number): Promise<MonthSnapshot>;
    private getPreviousPeriod;
    private todayInTimezone;
    private normalizeDateOnly;
    private formatDateKey;
    private endOfDay;
}
export {};
