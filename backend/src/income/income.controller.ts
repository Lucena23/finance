import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Income } from '@prisma/client';

import { AuthenticatedUser } from '../auth/jwt.strategy';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { FamilyScopeParam } from '../common/decorators/family-scope.decorator';
import { FamilyScope } from '../common/interceptors/family-scope.interceptor';
import { MemberWriteRequiresPlan } from '../plan/plan.decorators';
import { CreateIncomeDto } from './dto/create-income.dto';
import { QueryIncomesDto } from './dto/query-incomes.dto';
import { UpdateIncomeDto } from './dto/update-income.dto';
import {
  IncomeService,
  IncomeWithItems,
  PaginatedIncomes,
} from './income.service';

/**
 * IncomeController — CRUD de receitas familiares.
 * O familyAccountId é derivado exclusivamente do JWT via FamilyScopeInterceptor.
 */
@Controller('incomes')
export class IncomeController {
  constructor(private readonly incomeService: IncomeService) {}

  @Get()
  findAll(
    @FamilyScopeParam() scope: FamilyScope,
    @Query() query: QueryIncomesDto,
  ): Promise<PaginatedIncomes> {
    return this.incomeService.findAll(scope.familyAccountId, query);
  }

  @Get(':id')
  findOne(
    @FamilyScopeParam() scope: FamilyScope,
    @Param('id') id: string,
  ): Promise<IncomeWithItems> {
    return this.incomeService.findOne(scope.familyAccountId, id);
  }

  @MemberWriteRequiresPlan()
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @FamilyScopeParam() scope: FamilyScope,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateIncomeDto,
  ): Promise<IncomeWithItems> {
    return this.incomeService.create(
      scope.familyAccountId,
      user.userId,
      dto,
      user.role,
    );
  }

  @MemberWriteRequiresPlan()
  @Patch(':id')
  update(
    @FamilyScopeParam() scope: FamilyScope,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateIncomeDto,
  ): Promise<Income> {
    return this.incomeService.update(
      scope.familyAccountId,
      id,
      dto,
      user.role,
    );
  }

  @MemberWriteRequiresPlan()
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @FamilyScopeParam() scope: FamilyScope,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<void> {
    return this.incomeService.softDelete(
      scope.familyAccountId,
      id,
      user.role,
    );
  }

  @MemberWriteRequiresPlan()
  @Post(':id/cancel-recurrence')
  @HttpCode(HttpStatus.OK)
  cancelRecurrence(
    @FamilyScopeParam() scope: FamilyScope,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<Income> {
    return this.incomeService.cancelRecurrence(
      scope.familyAccountId,
      id,
      user.role,
    );
  }
}
