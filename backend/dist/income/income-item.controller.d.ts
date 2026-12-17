import { IncomeItem } from '@prisma/client';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { FamilyScope } from '../common/interceptors/family-scope.interceptor';
import { QueryIncomeItemsDto } from './dto/query-income-items.dto';
import { ReceiveIncomeItemDto } from './dto/receive-income-item.dto';
import { SkipIncomeItemDto } from './dto/skip-income-item.dto';
import { UpdateIncomeItemDto } from './dto/update-income-item.dto';
import { IncomeItemWithDetails, IncomeService, MonthlyIncomeItems } from './income.service';
export declare class IncomeItemController {
    private readonly incomeService;
    constructor(incomeService: IncomeService);
    getMonthItems(scope: FamilyScope, query: QueryIncomeItemsDto): Promise<MonthlyIncomeItems>;
    receive(scope: FamilyScope, user: AuthenticatedUser, id: string, dto: ReceiveIncomeItemDto): Promise<IncomeItemWithDetails>;
    undoReceive(scope: FamilyScope, user: AuthenticatedUser, id: string): Promise<IncomeItem>;
    skip(scope: FamilyScope, user: AuthenticatedUser, id: string, dto: SkipIncomeItemDto): Promise<IncomeItem>;
    restoreSkipped(scope: FamilyScope, user: AuthenticatedUser, id: string): Promise<IncomeItem>;
    updateItem(scope: FamilyScope, user: AuthenticatedUser, id: string, dto: UpdateIncomeItemDto): Promise<IncomeItem>;
}
