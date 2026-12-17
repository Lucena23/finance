/**
 * BalanceAdjustModal.tsx — Modal de ajuste manual auditável de saldo (v1.5.0).
 *
 * Permite ajustar o saldo real atual do mês (positivo ou negativo), exibe
 * quem foi o último membro a realizar ajuste (auditoria familiar) e sincroniza
 * o saldo em todo o sistema via evento `balance-updated`.
 */

import { History, Loader2, PencilLine, Save } from 'lucide-react';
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
import {
  ApiError,
  type BalanceAdjustmentInfo,
  type BalanceSummary,
} from '@/lib/api';
import { cn } from '@/lib/cn';
import { formatCurrency, parseCurrencyToCents } from '@/lib/utils';

export interface BalanceAdjustModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentRealBalance: number;
  month?: number;
  year?: number;
  lastAdjustment?: BalanceAdjustmentInfo | null;
  onAdjust: (payload: {
    newBalance: number;
    month?: number;
    year?: number;
    notes?: string;
  }) => Promise<BalanceSummary>;
}

function formatCentsForInput(cents: number): string {
  const abs = Math.abs(Math.trunc(cents));
  return (abs / 100).toFixed(2).replace('.', ',');
}

export function BalanceAdjustModal({
  open,
  onOpenChange,
  currentRealBalance,
  month,
  year,
  lastAdjustment,
  onAdjust,
}: BalanceAdjustModalProps): JSX.Element {
  const { openPremiumModal } = usePlan();
  const amountId = useId();
  const notesId = useId();

  const [isNegative, setIsNegative] = useState<boolean>(currentRealBalance < 0);
  const [amountInput, setAmountInput] = useState<string>(
    formatCentsForInput(currentRealBalance),
  );
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setIsNegative(currentRealBalance < 0);
      setAmountInput(formatCentsForInput(currentRealBalance));
      setNotes('');
      setError(null);
      setIsSubmitting(false);
    }
  }, [open, currentRealBalance]);

  const parsedAbsCents = Math.abs(parseCurrencyToCents(amountInput));
  const signedTargetCents = isNegative ? -parsedAbsCents : parsedAbsCents;

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      await onAdjust({
        newBalance: signedTargetCents,
        month,
        year,
        notes: notes.trim().length > 0 ? notes.trim() : undefined,
      });
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) {
        onOpenChange(false);
        openPremiumModal(err.feature ?? 'FAMILY_PLAN_EXPIRED');
        return;
      }
      setError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível ajustar o saldo.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[90vh] max-w-[calc(100vw-2rem)] overflow-x-hidden overflow-y-auto sm:max-w-[500px]"
        data-testid="balance-adjust-modal"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PencilLine aria-hidden="true" className="text-primary h-5 w-5" />
            Ajustar Saldo Real
          </DialogTitle>
          <DialogDescription>
            Informe o saldo disponível hoje nas suas contas para alinhar a
            previsão com a realidade. Saldo atual:{' '}
            <strong>{formatCurrency(currentRealBalance)}</strong>.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor={amountId}>Novo saldo real (R$)</Label>
              <div className="bg-muted flex items-center gap-1 rounded-md p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setIsNegative(false)}
                  data-testid="balance-adjust-sign-positive"
                  className={cn(
                    'rounded px-2 py-0.5 font-medium transition-colors',
                    !isNegative
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  + Positivo
                </button>
                <button
                  type="button"
                  onClick={() => setIsNegative(true)}
                  data-testid="balance-adjust-sign-negative"
                  className={cn(
                    'rounded px-2 py-0.5 font-medium transition-colors',
                    isNegative
                      ? 'bg-destructive/20 text-destructive'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  - Negativo
                </button>
              </div>
            </div>
            <Input
              id={amountId}
              type="text"
              inputMode="decimal"
              value={amountInput}
              onChange={(event) => {
                const raw = event.target.value;
                if (raw.startsWith('-')) {
                  setIsNegative(true);
                  setAmountInput(raw.slice(1));
                } else {
                  setAmountInput(raw);
                }
              }}
              placeholder="0,00"
              data-testid="balance-adjust-input"
            />
            <p className="text-muted-foreground text-xs">
              Saldo resultante:{' '}
              <strong
                className={cn(
                  signedTargetCents >= 0
                    ? 'text-emerald-400'
                    : 'text-destructive',
                )}
              >
                {formatCurrency(signedTargetCents)}
              </strong>
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor={notesId}>Motivo do ajuste (opcional)</Label>
            <Input
              id={notesId}
              type="text"
              maxLength={255}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Ex: Conferência de extrato bancário"
              data-testid="balance-adjust-notes"
            />
          </div>

          {lastAdjustment ? (
            <div
              data-testid="balance-last-adjustment"
              className="border-border bg-muted/40 flex min-w-0 items-center gap-2.5 overflow-hidden rounded-md border p-2.5 text-xs"
            >
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-slate-950"
                style={{
                  backgroundColor: lastAdjustment.adjustedBy.avatarColor,
                }}
              >
                {lastAdjustment.adjustedBy.initials}
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="text-foreground flex items-center gap-1 font-medium">
                  <History aria-hidden="true" className="h-3 w-3 shrink-0" />
                  Último ajuste por {lastAdjustment.adjustedBy.name}
                </span>
                <span className="text-muted-foreground break-words">
                  {formatCurrency(lastAdjustment.previousBalance)} →{' '}
                  {formatCurrency(lastAdjustment.newBalance)}
                  {lastAdjustment.notes ? ` · ${lastAdjustment.notes}` : ''}
                </span>
              </div>
            </div>
          ) : null}

          {error ? (
            <p
              role="alert"
              className="text-destructive text-sm font-medium"
              data-testid="balance-adjust-error"
            >
              {error}
            </p>
          ) : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row-reverse">
            <Button
              type="submit"
              disabled={isSubmitting}
              data-testid="balance-adjust-submit"
              className="w-full sm:w-auto"
            >
              {isSubmitting ? (
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              ) : (
                <Save aria-hidden="true" className="h-4 w-4" />
              )}
              Salvar saldo
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
              className="w-full sm:w-auto"
            >
              Cancelar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
