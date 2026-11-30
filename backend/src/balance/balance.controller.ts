import { Body, Controller, Get, Post, Query } from '@nestjs/common';

import { AuthenticatedUser } from '../auth/jwt.strategy';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { FamilyScopeParam } from '../common/decorators/family-scope.decorator';
import { FamilyScope } from '../common/interceptors/family-scope.interceptor';
import { PremiumFeature } from '../plan/plan.constants';
import { MemberWriteRequiresPlan, RequiresPremium } from '../plan/plan.decorators';
import { AdjustBalanceDto } from './dto/adjust-balance.dto';
import { ConfirmRolloverDto } from './dto/confirm-rollover.dto';
import { QueryBalanceDto } from './dto/query-balance.dto';
import { QueryHorizonDto } from './dto/query-horizon.dto';
import {
  BalanceHorizonResponse,
  BalanceService,
  BalanceSummary,
} from './balance.service';

/**
 * BalanceController — Saldo Real, Ajuste Auditado, Virada de Mês e Horizonte de Saldos.
 */
@Controller('balance')
export class BalanceController {
  constructor(private readonly balanceService: BalanceService) {}

  @Get('summary')
  getSummary(
    @FamilyScopeParam() scope: FamilyScope,
    @Query() query: QueryBalanceDto,
  ): Promise<BalanceSummary> {
    return this.balanceService.getSummary(scope.familyAccountId, query);
  }

  @MemberWriteRequiresPlan()
  @Post('adjust')
  adjustBalance(
    @FamilyScopeParam() scope: FamilyScope,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: AdjustBalanceDto,
  ): Promise<BalanceSummary> {
    return this.balanceService.adjustBalance(
      scope.familyAccountId,
      user.userId,
      user.role,
      dto,
    );
  }

  @MemberWriteRequiresPlan()
  @Post('rollover')
  confirmRollover(
    @FamilyScopeParam() scope: FamilyScope,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ConfirmRolloverDto,
  ): Promise<BalanceSummary> {
    return this.balanceService.confirmRollover(
      scope.familyAccountId,
      user.userId,
      user.role,
      dto,
    );
  }

  @RequiresPremium(PremiumFeature.BALANCE_HORIZON)
  @Get('horizon')
  getHorizon(
    @FamilyScopeParam() scope: FamilyScope,
    @Query() query: QueryHorizonDto,
  ): Promise<BalanceHorizonResponse> {
    return this.balanceService.getHorizon(scope.familyAccountId, query);
  }
}
