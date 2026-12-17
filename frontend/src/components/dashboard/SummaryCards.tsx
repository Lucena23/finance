/**
 * SummaryCards.tsx — Visão Geral estilo Pierre + Inteligência Financeira (v1.5.0).
 *
 * Primeira dobra limpa e objetiva:
 *  - Card Hero de Saldo (Saldo Atual, Previsto Fim do Mês, última auditoria e Ajustar)
 *  - Cards lado a lado de Entradas do Mês e Saídas do Mês
 *  - Radar de Juros, Encargos & Economia + Divisão por Membro
 */

import {
  AlertCircle,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Flame,
  Lock,
  PencilLine,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';

import { BalanceAdjustModal } from '@/components/balance/BalanceAdjustModal';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { usePlan } from '@/contexts/PlanContext';
import { useAuth } from '@/hooks/useAuth';
import { useBalance } from '@/hooks/useBalance';
import { useDashboardSummary } from '@/hooks/useDashboard';
import type { DashboardSummary } from '@/lib/api';
import { cn } from '@/lib/cn';
import { Role } from '@/lib/constants';
import { formatCurrency, formatPercentage } from '@/lib/utils';

interface SummaryCardsProps {
  month: number;
  year: number;
}

function MemberAvatar({
  initials,
  avatarColor,
}: {
  initials: string;
  avatarColor: string;
}): JSX.Element {
  return (
    <span
      aria-hidden="true"
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-sm"
      style={{ backgroundColor: avatarColor }}
    >
      {initials}
    </span>
  );
}

function MemberBreakdown({
  members,
  totalPaidMonth,
}: {
  members: DashboardSummary['memberBreakdown'];
  totalPaidMonth: number;
}): JSX.Element {
  if (members.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        Nenhum pagamento registrado por membros neste mês.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-3" data-testid="summary-member-breakdown">
      {members.map((member) => {
        const sharePct =
          totalPaidMonth > 0
            ? Math.min(100, (member.totalPaid / totalPaidMonth) * 100)
            : 0;

        return (
          <li key={member.userId} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <MemberAvatar
                  initials={member.initials}
                  avatarColor={member.avatarColor}
                />
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-medium">
                    {member.name}
                  </span>
                  <span className="text-muted-foreground text-[11px] tabular-nums">
                    {formatPercentage(sharePct)} do total quitado
                  </span>
                </div>
              </div>
              <span className="shrink-0 text-sm font-bold tabular-nums">
                {formatCurrency(member.totalPaid)}
              </span>
            </div>
            <div className="bg-muted/60 h-1.5 w-full overflow-hidden rounded-full">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${sharePct}%`,
                  backgroundColor: member.avatarColor,
                }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function SummaryCards({ month, year }: SummaryCardsProps): JSX.Element {
  const { user } = useAuth();
  const { hasPremiumAccess, openPremiumModal } = usePlan();
  const { summary, isLoading, error, refetch } = useDashboardSummary({
    month,
    year,
  });
  const { summary: balanceSummary, adjustBalance } = useBalance(month, year);

  const [isAdjustOpen, setIsAdjustOpen] = useState<boolean>(false);

  const isReadOnlyMember = user?.role === Role.MEMBER && !hasPremiumAccess;

  const handleOpenAdjust = (): void => {
    if (isReadOnlyMember) {
      openPremiumModal('FAMILY_PLAN_EXPIRED');
      return;
    }
    setIsAdjustOpen(true);
  };

  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2"
        data-testid="summary-cards-loading"
      >
        <span className="sr-only">Carregando resumo do mês…</span>
        <div className="bg-muted h-28 w-full animate-pulse rounded-lg sm:col-span-2" />
        <div className="bg-muted h-28 w-full animate-pulse rounded-lg" />
        <div className="bg-muted h-28 w-full animate-pulse rounded-lg" />
      </div>
    );
  }

  if (error || !summary) {
    return (
      <Card
        role="alert"
        className="border-destructive/40"
        data-testid="summary-cards-error"
      >
        <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
          <AlertCircle
            aria-hidden="true"
            className="text-destructive h-8 w-8"
          />
          <p className="text-sm font-medium">
            {error ?? 'Não foi possível carregar o resumo do painel.'}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
          >
            <RefreshCw aria-hidden="true" className="h-4 w-4" />
            Tentar novamente
          </Button>
        </CardContent>
      </Card>
    );
  }

  const currentRealBalance =
    balanceSummary?.currentRealBalance ?? summary.currentRealBalance ?? 0;
  const projectedEndOfMonth =
    balanceSummary?.projectedEndOfMonthBalance ??
    summary.projectedEndOfMonthBalance ??
    0;

  const totalReceivedIncome = summary.totalReceivedIncomeMonth ?? 0;
  const totalPendingIncome = summary.totalPendingIncomeMonth ?? 0;
  const totalMonthIncome = totalReceivedIncome + totalPendingIncome;
  const receivedProgressPct =
    totalMonthIncome > 0
      ? Math.min(100, (totalReceivedIncome / totalMonthIncome) * 100)
      : 0;

  const totalMonthExpense = summary.totalPaidMonth + summary.totalPendingMonth;
  const paidProgressPct =
    totalMonthExpense > 0
      ? Math.min(100, (summary.totalPaidMonth / totalMonthExpense) * 100)
      : 0;

  const totalInterest = summary.totalInterestMonth ?? 0;
  const interestCount = summary.interestCount ?? 0;
  const interestItems = summary.interestItems ?? [];
  const totalDiscount = summary.totalDiscountMonth ?? 0;
  const discountCount = summary.discountCount ?? 0;
  const overdueCount = summary.overdueCount ?? 0;
  const totalOverdueMonth = summary.totalOverdueMonth ?? 0;

  return (
    <div
      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
      data-testid="summary-cards"
    >
      {/* Hero de Saldo (Estilo Pierre) */}
      <Card
        className="border-primary/30 from-primary/10 via-card to-card bg-gradient-to-br sm:col-span-2"
        data-testid="summary-card-balance"
      >
        <CardContent className="flex flex-col gap-3 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
                  <Wallet
                    aria-hidden="true"
                    className="text-primary h-3.5 w-3.5"
                  />
                  Saldo Atual
                </span>
                <p
                  data-testid="summary-current-balance"
                  className={cn(
                    'text-2xl font-bold tracking-tight tabular-nums sm:text-3xl',
                    currentRealBalance >= 0
                      ? 'text-emerald-400'
                      : 'text-rose-400',
                  )}
                >
                  {formatCurrency(currentRealBalance)}
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleOpenAdjust}
                data-testid="summary-adjust-balance-button-mobile"
                className="h-8 shrink-0 gap-1 px-2.5 text-xs sm:hidden"
              >
                {isReadOnlyMember ? (
                  <Lock aria-hidden="true" className="h-3 w-3 text-amber-400" />
                ) : (
                  <PencilLine aria-hidden="true" className="h-3.5 w-3.5" />
                )}
                Ajustar
              </Button>
            </div>

            <div className="border-border/50 flex items-center justify-between gap-2 border-t pt-2.5 sm:border-t-0 sm:pt-0 sm:justify-end">
              <div className="flex w-full items-center justify-between sm:w-auto sm:flex-col sm:items-end">
                <span className="text-muted-foreground text-xs sm:text-[11px]">
                  Previsto Fim do Mês
                </span>
                <span
                  data-testid="summary-projected-balance"
                  className={cn(
                    'text-sm font-bold tabular-nums',
                    projectedEndOfMonth >= 0
                      ? 'text-foreground'
                      : 'text-rose-400',
                  )}
                >
                  {formatCurrency(projectedEndOfMonth)}
                </span>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleOpenAdjust}
                data-testid="summary-adjust-balance-button"
                className="hidden h-8 shrink-0 gap-1 px-2.5 text-xs sm:inline-flex"
              >
                {isReadOnlyMember ? (
                  <Lock aria-hidden="true" className="h-3 w-3 text-amber-400" />
                ) : (
                  <PencilLine aria-hidden="true" className="h-3.5 w-3.5" />
                )}
                Ajustar
              </Button>
            </div>
          </div>

          {balanceSummary?.lastAdjustment ? (
            <p className="text-muted-foreground border-border/60 border-t pt-2 text-[11px]">
              Último ajuste manual por{' '}
              <strong className="text-foreground font-medium">
                {balanceSummary.lastAdjustment.adjustedBy.name}
              </strong>
              {balanceSummary.lastAdjustment.notes
                ? ` — ${balanceSummary.lastAdjustment.notes}`
                : ''}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {/* Card Entradas do Mês */}
      <Card
        className="border-emerald-500/25 from-emerald-500/10 via-card to-card bg-gradient-to-br"
        data-testid="summary-card-income"
      >
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1.5">
          <CardTitle className="text-muted-foreground text-xs font-medium sm:text-sm">
            Entradas do Mês
          </CardTitle>
          <ArrowDownLeft
            aria-hidden="true"
            className="h-4 w-4 text-emerald-400"
          />
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <p
            className="text-xl font-bold text-emerald-400 tabular-nums sm:text-2xl"
            data-testid="summary-total-income"
          >
            {formatCurrency(totalMonthIncome)}
          </p>
          <div className="bg-muted/60 h-1.5 w-full overflow-hidden rounded-full">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${receivedProgressPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
            <span className="text-emerald-300">
              Recebido: <strong>{formatCurrency(totalReceivedIncome)}</strong>
            </span>
            <span className="text-muted-foreground">
              A receber: <strong>{formatCurrency(totalPendingIncome)}</strong>
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Card Saídas do Mês */}
      <Card
        className="border-orange-500/25 from-orange-500/10 via-card to-card bg-gradient-to-br"
        data-testid="summary-card-paid"
      >
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1.5">
          <CardTitle className="text-muted-foreground text-xs font-medium sm:text-sm">
            Saídas do Mês
          </CardTitle>
          <ArrowUpRight
            aria-hidden="true"
            className="h-4 w-4 text-orange-400"
          />
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <p
            className="text-xl font-bold text-orange-400 tabular-nums sm:text-2xl"
            data-testid="summary-total-expense"
          >
            {formatCurrency(totalMonthExpense)}
          </p>
          <div className="bg-muted/60 h-1.5 w-full overflow-hidden rounded-full">
            <div
              className="bg-primary h-full rounded-full transition-all duration-300"
              style={{ width: `${paidProgressPct}%` }}
            />
          </div>
          <div
            className="flex items-center justify-between gap-2 text-[11px] tabular-nums"
            data-testid="summary-card-pending"
          >
            <span className="text-foreground">
              Pago:{' '}
              <strong data-testid="summary-total-paid">
                {formatCurrency(summary.totalPaidMonth)}
              </strong>
            </span>
            <span className="text-orange-300">
              A pagar:{' '}
              <strong data-testid="summary-total-pending">
                {formatCurrency(summary.totalPendingMonth)}
              </strong>
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Radar de Juros, Multas & Economia */}
      <Card
        className={cn(
          'sm:col-span-2',
          totalInterest > 0
            ? 'border-rose-500/35 from-rose-500/10 via-card to-card bg-gradient-to-r'
            : 'border-primary/30 from-primary/10 via-card to-card bg-gradient-to-r',
        )}
        data-testid="summary-card-interest-radar"
      >
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <div className="flex items-center gap-2">
            {totalInterest > 0 ? (
              <Flame aria-hidden="true" className="h-4 w-4 text-rose-400" />
            ) : (
              <ShieldCheck
                aria-hidden="true"
                className="h-4 w-4 text-emerald-400"
              />
            )}
            <CardTitle className="text-sm font-semibold">
              Radar de Juros, Encargos & Economia
            </CardTitle>
          </div>
          <span className="border-primary/30 bg-primary/10 text-primary rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase">
            Meta: Zero Juros
          </span>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Bloco 1: Juros / Multas pagos */}
            <div
              className={cn(
                'flex flex-col justify-between gap-2 rounded-lg border p-3',
                totalInterest > 0
                  ? 'border-rose-500/40 bg-rose-500/10'
                  : 'border-emerald-500/30 bg-emerald-500/10',
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col gap-0.5">
                  <span className="text-muted-foreground text-xs font-medium">
                    Juros e Multas no mês
                  </span>
                  <span
                    className={cn(
                      'text-xl font-bold tabular-nums',
                      totalInterest > 0 ? 'text-rose-400' : 'text-emerald-400',
                    )}
                    data-testid="summary-total-interest"
                  >
                    {totalInterest > 0
                      ? `+${formatCurrency(totalInterest)}`
                      : 'R$ 0,00'}
                  </span>
                </div>
                {totalInterest > 0 ? (
                  <AlertTriangle
                    aria-hidden="true"
                    className="h-5 w-5 shrink-0 text-rose-400"
                  />
                ) : (
                  <CheckCircle2
                    aria-hidden="true"
                    className="h-5 w-5 shrink-0 text-emerald-400"
                  />
                )}
              </div>

              {totalInterest > 0 ? (
                <div className="flex flex-col gap-1 border-t border-rose-500/20 pt-2">
                  <span className="text-[11px] font-medium text-rose-300">
                    Registrado em {interestCount}{' '}
                    {interestCount === 1
                      ? 'conta quitada:'
                      : 'contas quitadas:'}
                  </span>
                  <ul className="flex flex-col gap-0.5">
                    {interestItems.map((it, idx) => (
                      <li
                        key={`${it.title}-${idx}`}
                        className="flex items-center justify-between text-[11px]"
                      >
                        <span className="text-muted-foreground truncate">
                          • {it.title}
                        </span>
                        <span className="shrink-0 font-semibold text-rose-300 tabular-nums">
                          +{formatCurrency(it.interestAmount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-muted-foreground text-[11px] leading-snug">
                  Sem juros ou multas registrados neste mês.
                </p>
              )}
            </div>

            {/* Bloco 2: Descontos / Economia + Atrasos */}
            <div className="border-border/70 bg-muted/25 flex flex-col justify-between gap-2 rounded-lg border p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col gap-0.5">
                  <span className="text-muted-foreground text-xs font-medium">
                    Economia com Descontos / Acordos
                  </span>
                  <span
                    className={cn(
                      'text-xl font-bold tabular-nums',
                      totalDiscount > 0
                        ? 'text-emerald-400'
                        : 'text-foreground',
                    )}
                    data-testid="summary-total-discount"
                  >
                    {totalDiscount > 0
                      ? `-${formatCurrency(totalDiscount)}`
                      : 'R$ 0,00'}
                  </span>
                </div>
                <Sparkles
                  aria-hidden="true"
                  className={cn(
                    'h-5 w-5 shrink-0',
                    totalDiscount > 0
                      ? 'text-emerald-400'
                      : 'text-muted-foreground',
                  )}
                />
              </div>

              {totalDiscount > 0 ? (
                <p className="text-[11px] font-medium text-emerald-300">
                  Economia conquistada em {discountCount}{' '}
                  {discountCount === 1
                    ? 'pagamento com desconto.'
                    : 'pagamentos com desconto.'}
                </p>
              ) : (
                <p className="text-muted-foreground text-[11px] leading-snug">
                  Registre pagamentos com desconto ou acordo para acompanhar sua
                  economia.
                </p>
              )}

              {overdueCount > 0 ? (
                <div className="flex items-center justify-between gap-2 rounded-md border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 text-[11px]">
                  <span className="font-medium text-amber-300">
                    ⚠️ {overdueCount}{' '}
                    {overdueCount === 1
                      ? 'conta vencida em risco'
                      : 'contas vencidas em risco'}
                  </span>
                  <span className="shrink-0 font-bold text-amber-200 tabular-nums">
                    {formatCurrency(totalOverdueMonth)}
                  </span>
                </div>
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Divisão Proporcional por Membro */}
      <Card className="sm:col-span-2" data-testid="summary-card-members">
        <CardHeader className="pb-2">
          <CardTitle className="text-muted-foreground text-sm font-medium">
            Divisão de Saídas Quitadas por Membro
          </CardTitle>
        </CardHeader>
        <CardContent>
          <MemberBreakdown
            members={summary.memberBreakdown}
            totalPaidMonth={summary.totalPaidMonth}
          />
        </CardContent>
      </Card>

      <BalanceAdjustModal
        open={isAdjustOpen}
        onOpenChange={setIsAdjustOpen}
        currentRealBalance={currentRealBalance}
        month={month}
        year={year}
        lastAdjustment={balanceSummary?.lastAdjustment}
        onAdjust={adjustBalance}
      />
    </div>
  );
}
