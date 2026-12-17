import { Module } from '@nestjs/common';

import { PlanModule } from '../plan/plan.module';
import { PrismaModule } from '../prisma/prisma.module';
import { IncomeItemController } from './income-item.controller';
import { IncomeController } from './income.controller';
import { IncomeService } from './income.service';

@Module({
  imports: [PrismaModule, PlanModule],
  controllers: [IncomeController, IncomeItemController],
  providers: [IncomeService],
  exports: [IncomeService],
})
export class IncomeModule {}
