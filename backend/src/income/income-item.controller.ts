import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
} from '@nestjs/common';
import { IncomeItem } from '@prisma/client';

import { AuthenticatedUser } from '../auth/jwt.strategy';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { FamilyScopeParam } from '../common/decorators/family-scope.decorator';
import { FamilyScope } from '../common/interceptors/family-scope.interceptor';
import { MemberWriteRequiresPlan } from '../plan/plan.decorators';
import { QueryIncomeItemsDto } from './dto/query-income-items.dto';
import { ReceiveIncomeItemDto } from './dto/receive-income-item.dto';
import { SkipIncomeItemDto } from './dto/skip-income-item.dto';
import { UpdateIncomeItemDto } from './dto/update-income-item.dto';
import {
  IncomeItemWithDetails,
  IncomeService,
  MonthlyIncomeItems,
} from './income.service';

/**
 * IncomeItemController — Agenda de recebimentos, confirmação e ajuste fino.
 */
@Controller('income-items')
export class IncomeItemController {
  constructor(private readonly incomeService: IncomeService) {}

  @Get('month')
  getMonthItems(
    @FamilyScopeParam() scope: FamilyScope,
    @Query() query: QueryIncomeItemsDto,
  ): Promise<MonthlyIncomeItems> {
    return this.incomeService.getMonthItems(scope.familyAccountId, query);
  }

  @MemberWriteRequiresPlan()
  @Patch(':id/receive')
  receive(
    @FamilyScopeParam() scope: FamilyScope,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: ReceiveIncomeItemDto,
  ): Promise<IncomeItemWithDetails> {
    return this.incomeService.receive(
      scope.familyAccountId,
      id,
      user.userId,
      dto,
      user.role,
    );
  }

  @MemberWriteRequiresPlan()
  @Patch(':id/undo-receive')
  undoReceive(
    @FamilyScopeParam() scope: FamilyScope,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<IncomeItem> {
    return this.incomeService.undoReceive(
      scope.familyAccountId,
      id,
      user.role,
    );
  }

  @MemberWriteRequiresPlan()
  @Patch(':id/skip')
  skip(
    @FamilyScopeParam() scope: FamilyScope,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: SkipIncomeItemDto,
  ): Promise<IncomeItem> {
    return this.incomeService.skipItem(
      scope.familyAccountId,
      id,
      user.userId,
      dto.reason,
      user.role,
    );
  }

  @MemberWriteRequiresPlan()
  @Patch(':id/restore')
  restoreSkipped(
    @FamilyScopeParam() scope: FamilyScope,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<IncomeItem> {
    return this.incomeService.restoreSkippedItem(
      scope.familyAccountId,
      id,
      user.role,
    );
  }

  @MemberWriteRequiresPlan()
  @Patch(':id')
  updateItem(
    @FamilyScopeParam() scope: FamilyScope,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateIncomeItemDto,
  ): Promise<IncomeItem> {
    return this.incomeService.updateItem(
      scope.familyAccountId,
      id,
      dto,
      user.role,
    );
  }
}
