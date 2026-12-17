/**
 * BalanceHorizonMatrix.tsx — Matriz diária "Horizonte de Saldos" (v1.5.0).
 *
 * Exibe dia a dia (1..31) a projeção de saldo acumulado para os próximos
 * 3 ou 6 meses, destacando dias no verde e no vermelho e permitindo clicar
 * em qualquer dia para inspecionar entradas, saídas e saldo resultante.
 *
 * Recurso Premium (BALANCE_HORIZON): para contas Free exibe preview borrado
 * sem disparar requisição ao backend.
 */

import {
  AlertTriangle,
  CalendarRange,
  CheckCircle2,
  Crown,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { usePlan } from '@/contexts/PlanContext';
import {
  ApiError,
  balanceApi,
  type BalanceHorizonResponse,
  type HorizonDayCell,
} from '@/lib/api';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/utils';

const MONTH_SHORT: readonly string[] = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

const PREVIEW_DAYS: readonly number[] = [19, 20, 21, 22, 23, 24, 25];

const HORIZON_BRL_FORMATTER = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

function formatWholeBrl(cents: number): string {
  if (!Number.isFinite(cents)) {
    return 'R$ 0';
  }
  return HORIZON_BRL_FORMATTER.format(Math.round(cents / 100));
}

function formatBrDateFromIso(iso: string): string {
  const parts = iso.slice(0, 10).split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function formatMonthHeader(year: number, month: number): string {
  const label = MONTH_SHORT[month - 1] ?? String(month);
  const shortYear = String(year).slice(-2);
  return `${label}/${shortYear}`;
}

export function BalanceHorizonMatrix(): JSX.Element {
  const { hasPremiumAccess, openPremiumModal } = usePlan();

  const [monthsCount, setMonthsCount] = useState<3 | 6>(3);
  const [data, setData] = useState<BalanceHorizonResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(hasPremiumAccess);
  const [error, setError] = useState<string | null>(null);
  const [selectedCell, setSelectedCell] = useState<HorizonDayCell | null>(null);

  const fetchHorizon = useCallback(async (): Promise<void> => {
    if (!hasPremiumAccess) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await balanceApi.horizon(monthsCount);
      setData(response);
      setSelectedCell(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) {
        setError(null);
        return;
      }
      setError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível carregar o horizonte de saldos.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [hasPremiumAccess, monthsCount]);

  useEffect(() => {
    void fetchHorizon();
  }, [fetchHorizon]);

  useEffect(() => {
    if (!hasPremiumAccess) return;
    const handleSync = (): void => {
      void fetchHorizon();
    };
    window.addEventListener('balance-updated', handleSync);
    window.addEventListener('payment-undone', handleSync);
    return () => {
      window.removeEventListener('balance-updated', handleSync);
      window.removeEventListener('payment-undone', handleSync);
    };
  }, [hasPremiumAccess, fetchHorizon]);

  // Indexa dias por mês para renderizar matriz alinhada 1..31 em O(1).
  const dayMapsByMonth = useMemo(() => {
    if (!data) return [];
    return data.months.map((col) => {
      const map = new Map<number, HorizonDayCell>();
      for (const cell of col.days) {
        map.set(cell.day, cell);
      }
      return { year: col.year, month: col.month, map };
    });
  }, [data]);

  const maxDays = useMemo(() => {
    if (!data || data.months.length === 0) return 31;
    let highest = 0;
    for (const col of data.months) {
      for (const cell of col.days) {
        if (cell.day > highest) highest = cell.day;
      }
    }
    return highest || 31;
  }, [data]);

  if (!hasPremiumAccess) {
    return (
      <Card
        className="border-amber-500/30 overflow-hidden"
        data-testid="balance-horizon-paywall"
      >
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <CalendarRange
              aria-hidden="true"
              className="text-primary h-4 w-4"
            />
            Horizonte de Saldos Diários
          </CardTitle>
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-400">
            <Crown aria-hidden="true" className="h-3 w-3" />
            Premium
          </span>
        </CardHeader>
        <CardContent className="relative p-4 pt-1">
          <div
            aria-hidden="true"
            className="pointer-events-none select-none opacity-55 blur-[2px]"
          >
            <div className="grid grid-cols-3 gap-2 text-center text-xs font-semibold">
              <div className="bg-muted rounded py-1">Mês 1</div>
              <div className="bg-muted rounded py-1">Mês 2</div>
              <div className="bg-muted rounded py-1">Mês 3</div>
              {PREVIEW_DAYS.map((d) => (
                <div key={d} className="contents">
                  <div className="rounded bg-emerald-500/20 py-1 text-emerald-300">
                    {d}: R$ 2.400
                  </div>
                  <div
                    className={cn(
                      'rounded py-1',
                      d >= 23
                        ? 'bg-rose-500/25 text-rose-300'
                        : 'bg-emerald-500/20 text-emerald-300',
                    )}
                  >
                    {d}: {d >= 23 ? '-R$ 420' : 'R$ 1.100'}
                  </div>
                  <div className="rounded bg-rose-500/25 py-1 text-rose-300">
                    {d}: -R$ 1.200
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-background/70 absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center backdrop-blur-[1px]">
            <p className="max-w-sm text-xs sm:text-sm font-medium">
              Preveja dia a dia quando o saldo pode ficar positivo ou negativo nos
              próximos 3 a 6 meses.
            </p>
            <Button
              type="button"
              size="sm"
              onClick={() => openPremiumModal('BALANCE_HORIZON')}
              data-testid="horizon-unlock-button"
              className="gap-1.5 border border-amber-400 bg-gradient-to-r from-amber-500 to-yellow-500 font-bold text-slate-950 hover:brightness-105"
            >
              <Lock aria-hidden="true" className="h-3.5 w-3.5" />
              Desbloquear Horizonte de Saldos
              <Crown aria-hidden="true" className="h-3.5 w-3.5" />
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="balance-horizon-card">
      <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-2 pb-2">
        <div className="flex flex-col gap-0.5">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <CalendarRange
              aria-hidden="true"
              className="text-primary h-4 w-4"
            />
            Horizonte de Saldos Diários
          </CardTitle>
          <p className="text-muted-foreground text-xs">
            Projeção diária a partir de todas as entradas e saídas lançadas.
          </p>
        </div>

        <div
          role="group"
          aria-label="Período do horizonte"
          className="bg-muted/70 border-border inline-flex rounded-md border p-0.5 text-xs"
        >
          <button
            type="button"
            onClick={() => setMonthsCount(3)}
            data-testid="horizon-months-3"
            className={cn(
              'rounded px-2.5 py-1 font-medium transition-colors',
              monthsCount === 3
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            3 meses
          </button>
          <button
            type="button"
            onClick={() => setMonthsCount(6)}
            data-testid="horizon-months-6"
            className={cn(
              'rounded px-2.5 py-1 font-medium transition-colors',
              monthsCount === 6
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            6 meses
          </button>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        {isLoading ? (
          <div
            role="status"
            aria-live="polite"
            className="bg-muted h-52 w-full animate-pulse rounded-md"
            data-testid="balance-horizon-loading"
          >
            <span className="sr-only">Carregando horizonte de saldos…</span>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="border-destructive/40 flex flex-col items-center gap-2 rounded-md border p-4 text-center"
            data-testid="balance-horizon-error"
          >
            <p className="text-xs font-medium text-destructive">{error}</p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void fetchHorizon()}
            >
              <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
              Tentar novamente
            </Button>
          </div>
        ) : data ? (
          <>
            {/* Banner de Alerta / Tranquilidade */}
            {data.firstNegativeDate ? (
              <div
                data-testid="horizon-negative-alert"
                className="flex flex-col gap-1.5 rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-300 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:py-2"
              >
                <div className="flex items-start gap-2 font-medium sm:items-center">
                  <AlertTriangle
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 sm:mt-0"
                  />
                  <span className="leading-snug">
                    Atenção: projeção fica negativa em{' '}
                    <strong className="whitespace-nowrap font-bold text-rose-200">
                      {formatBrDateFromIso(data.firstNegativeDate)}
                    </strong>
                  </span>
                </div>
                <span className="pl-6 font-semibold tabular-nums sm:pl-0">
                  Menor saldo: {formatCurrency(data.lowestProjectedBalance)}
                </span>
              </div>
            ) : (
              <div
                data-testid="horizon-positive-banner"
                className="flex flex-col gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-300 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:py-2"
              >
                <div className="flex items-start gap-2 font-medium sm:items-center">
                  <CheckCircle2
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 sm:mt-0"
                  />
                  <span className="leading-snug">
                    Caixa positivo nos próximos {monthsCount} meses
                  </span>
                </div>
                <span className="pl-6 font-semibold tabular-nums sm:pl-0">
                  Menor saldo: {formatCurrency(data.lowestProjectedBalance)}
                </span>
              </div>
            )}

            {/* Detalhe do dia selecionado */}
            {selectedCell ? (
              <div
                data-testid="horizon-day-detail"
                className="border-border bg-muted/40 flex flex-wrap items-center justify-between gap-3 rounded-md border px-3 py-2 text-xs"
              >
                <span className="font-semibold">
                  Dia {formatBrDateFromIso(selectedCell.date)}
                </span>
                <div className="flex flex-wrap items-center gap-3 tabular-nums">
                  <span className="text-emerald-400">
                    Entradas: +{formatCurrency(selectedCell.dayIncome)}
                  </span>
                  <span className="text-orange-400">
                    Saídas: -{formatCurrency(selectedCell.dayExpense)}
                  </span>
                  <span
                    className={cn(
                      'font-bold',
                      selectedCell.isNegative
                        ? 'text-rose-400'
                        : 'text-emerald-400',
                    )}
                  >
                    Saldo: {formatCurrency(selectedCell.projectedBalance)}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground text-[11px]">
                Toque em qualquer dia na grade para ver entradas e saídas daquela
                data.
              </p>
            )}

            {/* Matriz de dias 1..31 lado a lado por mês */}
            <div className="overflow-x-auto rounded-md border border-border">
              <table className="w-full border-collapse text-center text-[11px]">
                <thead>
                  <tr className="bg-muted/80 border-b border-border">
                    <th className="text-muted-foreground w-8 px-1.5 py-1.5 font-semibold">
                      Dia
                    </th>
                    {dayMapsByMonth.map((col) => (
                      <th
                        key={`${col.year}-${col.month}`}
                        className="min-w-[92px] px-1.5 py-1.5 font-semibold text-foreground"
                      >
                        {formatMonthHeader(col.year, col.month)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: maxDays }, (_, idx) => idx + 1).map(
                    (dayNum) => (
                      <tr
                        key={dayNum}
                        className="border-b border-border/40 last:border-b-0"
                      >
                        <td className="text-muted-foreground bg-muted/30 px-1.5 py-1 font-medium tabular-nums">
                          {dayNum}
                        </td>
                        {dayMapsByMonth.map((col) => {
                          const cell = col.map.get(dayNum);
                          if (!cell) {
                            return (
                              <td
                                key={`${col.year}-${col.month}-${dayNum}`}
                                className="text-muted-foreground/40 px-1 py-1"
                              >
                                —
                              </td>
                            );
                          }

                          const isSelected = selectedCell?.date === cell.date;
                          const hasMovement =
                            cell.dayIncome > 0 || cell.dayExpense > 0;

                          return (
                            <td
                              key={cell.date}
                              className="p-0.5"
                            >
                              <button
                                type="button"
                                onClick={() => setSelectedCell(cell)}
                                data-testid={`horizon-cell-${cell.date}`}
                                title={`${formatBrDateFromIso(cell.date)}: ${formatCurrency(cell.projectedBalance)}`}
                                className={cn(
                                  'w-full whitespace-nowrap rounded px-1.5 py-1 font-medium tabular-nums transition-all',
                                  cell.isNegative
                                    ? 'bg-rose-500/20 text-rose-300 hover:bg-rose-500/30'
                                    : 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25',
                                  cell.isPast && !cell.isToday && 'opacity-65',
                                  cell.isToday &&
                                    'ring-primary ring-2 ring-inset font-bold',
                                  isSelected && 'ring-foreground ring-2',
                                  hasMovement && 'underline decoration-dotted underline-offset-2',
                                )}
                              >
                                {formatWholeBrl(cell.projectedBalance)}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}
