/**
 * DashboardPage.tsx — Visão Geral unificada (v1.5.0).
 *
 * Exibe:
 *  1. SummaryCards estilo Pierre (Saldo Atual, Previsto, Entradas vs Saídas, Radar e Membros)
 *  2. BalanceHorizonMatrix (Horizonte de Saldos Diários para 3 ou 6 meses)
 *  3. Banner de Ads (exclusivo para contas Free)
 *  4. CategoryDonut (Saídas por Categoria)
 *  5. MonthlyBars (Evolução Mensal: Entradas vs Saídas)
 *  6. YearlyQualityCard (Qualidade do Histórico Anual)
 */

import { useState } from 'react';

import { AnimatedAdBanner } from '@/components/ads/AnimatedAdBanner';
import { BalanceHorizonMatrix } from '@/components/dashboard/BalanceHorizonMatrix';
import { CategoryDonut } from '@/components/dashboard/CategoryDonut';
import { MonthlyBars } from '@/components/dashboard/MonthlyBars';
import { ReportModal } from '@/components/dashboard/ReportModal';
import { SummaryCards } from '@/components/dashboard/SummaryCards';
import { YearlyQualityCard } from '@/components/dashboard/YearlyQualityCard';
import {
  MonthCarousel,
  getPeriodForOffset,
} from '@/components/payment/MonthCarousel';
import { LockedMonthOverlay } from '@/components/plan/LockedMonthOverlay';
import { usePlan } from '@/contexts/PlanContext';

export function DashboardPage(): JSX.Element {
  const { canViewPeriod, hasPremiumAccess } = usePlan();
  const [monthOffset, setMonthOffset] = useState<number>(0);

  const { month: selectedMonth, year: selectedYear } =
    getPeriodForOffset(monthOffset);
  const isMonthUnlocked = canViewPeriod(selectedMonth, selectedYear);

  return (
    <section className="flex flex-col gap-4 pb-16">
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h1 className="text-xl font-bold tracking-tight">Visão Geral</h1>
          <p className="text-muted-foreground truncate text-xs sm:text-sm">
            Resumo de entradas, saídas e projeção do mês.
          </p>
        </div>

        <ReportModal />
      </header>

      <MonthCarousel value={monthOffset} onSelect={setMonthOffset} />

      {!isMonthUnlocked ? (
        <>
          <LockedMonthOverlay
            month={selectedMonth}
            year={selectedYear}
            variant="dashboard"
            onBackToCurrentMonth={() => setMonthOffset(0)}
          />
          {!hasPremiumAccess && (
            <div className="pt-2 pb-2">
              <AnimatedAdBanner type="rectangle" />
            </div>
          )}
        </>
      ) : (
        <>
          <SummaryCards month={selectedMonth} year={selectedYear} />

          <BalanceHorizonMatrix />

          {!hasPremiumAccess && (
            <div className="pt-1 pb-1">
              <AnimatedAdBanner type="rectangle" />
            </div>
          )}

          <CategoryDonut month={selectedMonth} year={selectedYear} />

          <MonthlyBars year={selectedYear} />

          <YearlyQualityCard year={selectedYear} />
        </>
      )}
    </section>
  );
}
