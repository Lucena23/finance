import { Module } from '@nestjs/common';

import { PlanModule } from '../plan/plan.module';
import { PrismaModule } from '../prisma/prisma.module';
import { BalanceController } from './balance.controller';
import { BalanceService } from './balance.service';

@Module({
  imports: [PrismaModule, PlanModule],
  controllers: [BalanceController],
  providers: [BalanceService],
  exports: [BalanceService],
})
export class BalanceModule {}
