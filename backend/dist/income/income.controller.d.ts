import { Income } from '@prisma/client';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { FamilyScope } from '../common/interceptors/family-scope.interceptor';
import { CreateIncomeDto } from './dto/create-income.dto';
import { QueryIncomesDto } from './dto/query-incomes.dto';
import { UpdateIncomeDto } from './dto/update-income.dto';
import { IncomeService, IncomeWithItems, PaginatedIncomes } from './income.service';
export declare class IncomeController {
    private readonly incomeService;
    constructor(incomeService: IncomeService);
    findAll(scope: FamilyScope, query: QueryIncomesDto): Promise<PaginatedIncomes>;
    findOne(scope: FamilyScope, id: string): Promise<IncomeWithItems>;
    create(scope: FamilyScope, user: AuthenticatedUser, dto: CreateIncomeDto): Promise<IncomeWithItems>;
    update(scope: FamilyScope, user: AuthenticatedUser, id: string, dto: UpdateIncomeDto): Promise<Income>;
    remove(scope: FamilyScope, user: AuthenticatedUser, id: string): Promise<void>;
    cancelRecurrence(scope: FamilyScope, user: AuthenticatedUser, id: string): Promise<Income>;
}
