/**
 * MonthRolloverModal.tsx — Modal de decisão na virada de mês (v1.5.0).
 *
 * Exibido automaticamente ao abrir um novo mês quando existem movimentos do
 * mês anterior (`needsRolloverConfirmation === true`), permitindo escolher:
 *  - Manter o saldo anterior (CARRY_OVER)
 *  - Informar saldo real atual (ADJUST)
 *  - Zerar saldo do mês (RESET)
 */

import {
  ArrowRight,
  CalendarSync,
  CheckCircle2,
  Loader2,
  PencilLine,
  RotateCcw,
} from 'lucide-react';
import { type FormEvent, useEffect, useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePlan } from '@/contexts/PlanContext';
import { useAuth } from '@/hooks/useAuth';
import { useBalance } from '@/hooks/useBalance';
import { ApiError, type BalanceSummary } from '@/lib/api';
import { cn } from '@/lib/cn';
import { Role, RolloverAction } from '@/lib/constants';
import { formatCurrency, parseCurrencyToCents } from '@/lib/utils';

export interface MonthRolloverModalProps {
  /** Overrides opcionais para testes unitários isolados. */
  summaryOverride?: BalanceSummary | null;
  onConfirmOverride?: (payload: {
    action: RolloverAction;
    customBalance?: number;
    month?: number;
    year?: number;
  }) => Promise<BalanceSummary>;
}

function dismissStorageKey(year: number, month: number): string {
  return `aksurim_rollover_dismissed_${year}_${month}`;
}

export function MonthRolloverModal({
  summaryOverride,
  onConfirmOverride,
}: MonthRolloverModalProps): JSX.Element | null {
  const { user, isAuthenticated } = useAuth();
  const { hasPremiumAccess, openPremiumModal } = usePlan();
  const balanceHook = useBalance();

  const summary =
    summaryOverride !== undefined ? summaryOverride : balanceHook.summary;
  const confirmFn = onConfirmOverride ?? balanceHook.confirmRollover;

  const customInputId = useId();

  const [selectedAction, setSelectedAction] = useState<RolloverAction>(
    RolloverAction.CARRY_OVER,
  );
  const [isNegative, setIsNegative] = useState<boolean>(false);
  const [customInput, setCustomInput] = useState<string>('0,00');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [dismissedForPeriod, setDismissedForPeriod] = useState<string | null>(
    null,
  );

  const isReadOnlyMember = user?.role === Role.MEMBER && !hasPremiumAccess;
  const periodKey = summary ? `${summary.year}-${summary.month}` : null;

  const isDismissedInSession = Boolean(
    summary &&
      typeof sessionStorage !== 'undefined' &&
      sessionStorage.getItem(dismissStorageKey(summary.year, summary.month)) ===
        '1',
  );

  const shouldShow = Boolean(
    isAuthenticated &&
      !isReadOnlyMember &&
      summary?.needsRolloverConfirmation &&
      periodKey !== dismissedForPeriod &&
      !isDismissedInSession,
  );

  useEffect(() => {
    if (summary?.needsRolloverConfirmation) {
      setSelectedAction(RolloverAction.CARRY_OVER);
      setIsNegative(summary.previousMonthClosingBalance < 0);
      setCustomInput(
        (Math.abs(Math.trunc(summary.previousMonthClosingBalance)) / 100)
          .toFixed(2)
          .replace('.', ','),
      );
      setError(null);
    }
  }, [summary?.needsRolloverConfirmation, summary?.previousMonthClosingBalance]);

  if (!shouldShow || !summary) {
    return null;
  }

  const prevLabel = summary.previousPeriod
    ? `${String(summary.previousPeriod.month).padStart(2, '0')}/${summary.previousPeriod.year}`
    : 'mês anterior';
  const curLabel = `${String(summary.month).padStart(2, '0')}/${summary.year}`;

  const customAbsCents = Math.abs(parseCurrencyToCents(customInput));
  const customSignedCents = isNegative ? -customAbsCents : customAbsCents;

  const handleDismissForNow = (): void => {
    try {
      sessionStorage.setItem(
        dismissStorageKey(summary.year, summary.month),
        '1',
      );
    } catch {
      /* ambiente sem sessionStorage */
    }
    setDismissedForPeriod(periodKey);
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      await confirmFn({
        action: selectedAction,
        customBalance:
          selectedAction === RolloverAction.ADJUST
            ? customSignedCents
            : undefined,
        month: summary.month,
        year: summary.year,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) {
        handleDismissForNow();
        openPremiumModal(err.feature ?? 'FAMILY_PLAN_EXPIRED');
        return;
      }
      setError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível confirmar a virada de mês.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={shouldShow}
      onOpenChange={(open) => {
        if (!open) handleDismissForNow();
      }}
    >
      <DialogContent
        className="max-h-[90vh] max-w-[calc(100vw-2rem)] overflow-x-hidden overflow-y-auto sm:max-w-[500px]"
        data-testid="month-rollover-modal"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarSync
              aria-hidden="true"
              className="text-primary h-5 w-5"
            />
            Virada de Mês ({curLabel})
          </DialogTitle>
          <DialogDescription>
            O mês {prevLabel} fechou com saldo de{' '}
            <strong
              className={cn(
                summary.previousMonthClosingBalance >= 0
                  ? 'text-emerald-400'
                  : 'text-destructive',
              )}
            >
              {formatCurrency(summary.previousMonthClosingBalance)}
            </strong>
            . Como deseja iniciar este novo mês?
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex min-w-0 flex-col gap-3">
          {/* Opção 1: Manter saldo anterior */}
          <button
            type="button"
            onClick={() => setSelectedAction(RolloverAction.CARRY_OVER)}
            data-testid="rollover-option-CARRY_OVER"
            className={cn(
              'flex items-start gap-3 rounded-lg border p-3 text-left transition-colors',
              selectedAction === RolloverAction.CARRY_OVER
                ? 'border-primary bg-primary/10'
                : 'border-border hover:bg-muted/40',
            )}
          >
            <ArrowRight
              aria-hidden="true"
              className="text-primary mt-0.5 h-4 w-4 shrink-0"
            />
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold">
                Manter saldo de {prevLabel}
              </span>
              <span className="text-muted-foreground text-xs">
                Iniciar {curLabel} com{' '}
                <strong>
                  {formatCurrency(summary.previousMonthClosingBalance)}
                </strong>
                .
              </span>
            </div>
          </button>

          {/* Opção 2: Informar saldo real */}
          <div
            className={cn(
              'flex flex-col gap-2.5 rounded-lg border p-3 transition-colors',
              selectedAction === RolloverAction.ADJUST
                ? 'border-primary bg-primary/10'
                : 'border-border hover:bg-muted/40',
            )}
          >
            <button
              type="button"
              onClick={() => setSelectedAction(RolloverAction.ADJUST)}
              data-testid="rollover-option-ADJUST"
              className="flex items-start gap-3 text-left"
            >
              <PencilLine
                aria-hidden="true"
                className="text-primary mt-0.5 h-4 w-4 shrink-0"
              />
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold">
                  Informar saldo real atual
                </span>
                <span className="text-muted-foreground text-xs">
                  Digite quanto há disponível hoje na sua conta.
                </span>
              </div>
            </button>

            {selectedAction === RolloverAction.ADJUST ? (
              <div className="flex flex-col gap-2 pl-7">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={customInputId} className="text-xs">
                    Valor inicial (R$)
                  </Label>
                  <div className="bg-muted flex items-center gap-1 rounded p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setIsNegative(false)}
                      className={cn(
                        'rounded px-1.5 py-0.5 font-medium',
                        !isNegative
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'text-muted-foreground',
                      )}
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsNegative(true)}
                      className={cn(
                        'rounded px-1.5 py-0.5 font-medium',
                        isNegative
                          ? 'bg-destructive/20 text-destructive'
                          : 'text-muted-foreground',
                      )}
                    >
                      -
                    </button>
                  </div>
                </div>
                <Input
                  id={customInputId}
                  type="text"
                  inputMode="decimal"
                  value={customInput}
                  onChange={(event) => {
                    const raw = event.target.value;
                    if (raw.startsWith('-')) {
                      setIsNegative(true);
                      setCustomInput(raw.slice(1));
                    } else {
                      setCustomInput(raw);
                    }
                  }}
                  placeholder="0,00"
                  data-testid="rollover-custom-balance-input"
                />
              </div>
            ) : null}
          </div>

          {/* Opção 3: Zerar saldo */}
          <button
            type="button"
            onClick={() => setSelectedAction(RolloverAction.RESET)}
            data-testid="rollover-option-RESET"
            className={cn(
              'flex items-start gap-3 rounded-lg border p-3 text-left transition-colors',
              selectedAction === RolloverAction.RESET
                ? 'border-primary bg-primary/10'
                : 'border-border hover:bg-muted/40',
            )}
          >
            <RotateCcw
              aria-hidden="true"
              className="text-muted-foreground mt-0.5 h-4 w-4 shrink-0"
            />
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold">
                Zerar saldo inicial (R$ 0,00)
              </span>
              <span className="text-muted-foreground text-xs">
                Começar {curLabel} do zero, sem carregar saldo do mês anterior.
              </span>
            </div>
          </button>

          {error ? (
            <p
              role="alert"
              className="text-destructive text-sm font-medium"
              data-testid="rollover-error"
            >
              {error}
            </p>
          ) : null}

          <div className="flex flex-col gap-2 pt-2 sm:flex-row-reverse">
            <Button
              type="submit"
              disabled={isSubmitting}
              data-testid="rollover-confirm-button"
              className="w-full sm:w-auto"
            >
              {isSubmitting ? (
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
              )}
              Confirmar abertura do mês
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={isSubmitting}
              onClick={handleDismissForNow}
              data-testid="rollover-dismiss-button"
              className="w-full sm:w-auto"
            >
              Decidir depois
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
