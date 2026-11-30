import { Module } from '@nestjs/common';

import { BalanceModule } from '../balance/balance.module';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

/**
 * DashboardModule — Painel gerencial (cards, distribuição por categoria,
 * evolução mensal, saldo e entradas/saídas).
 * ARCHITECTURE §2 — TAREFA 28.
 */
@Module({
  imports: [BalanceModule],
  controllers: [DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}
