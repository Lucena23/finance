import { AuthenticatedUser } from '../auth/jwt.strategy';
import { FamilyScope } from '../common/interceptors/family-scope.interceptor';
import { AdjustBalanceDto } from './dto/adjust-balance.dto';
import { ConfirmRolloverDto } from './dto/confirm-rollover.dto';
import { QueryBalanceDto } from './dto/query-balance.dto';
import { QueryHorizonDto } from './dto/query-horizon.dto';
import { BalanceHorizonResponse, BalanceService, BalanceSummary } from './balance.service';
export declare class BalanceController {
    private readonly balanceService;
    constructor(balanceService: BalanceService);
    getSummary(scope: FamilyScope, query: QueryBalanceDto): Promise<BalanceSummary>;
    adjustBalance(scope: FamilyScope, user: AuthenticatedUser, dto: AdjustBalanceDto): Promise<BalanceSummary>;
    confirmRollover(scope: FamilyScope, user: AuthenticatedUser, dto: ConfirmRolloverDto): Promise<BalanceSummary>;
    getHorizon(scope: FamilyScope, query: QueryHorizonDto): Promise<BalanceHorizonResponse>;
}
