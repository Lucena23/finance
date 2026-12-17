/**
 * SkipOrDeleteModal.tsx — Modal de decisão ao dispensar/excluir item na tela Pagamentos (v1.5.0).
 *
 * Permite ao usuário escolher de forma consciente e auditável entre:
 *  1. Remover apenas no mês selecionado (SKIPPED) — mantém parcelas futuras e permite restaurar.
 *  2. Excluir o lançamento completo (este e futuros) — equivalente à exclusão em Lançamentos.
 */

import { CalendarOff, Loader2, Trash2 } from 'lucide-react';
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
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/utils';

export type SkipOrDeleteMode = 'SKIP_MONTH' | 'DELETE_ALL';

export interface SkipOrDeleteTarget {
  itemId: string;
  parentId: string;
  title: string;
  amount: number;
  kind: 'EXPENSE' | 'INCOME';
  periodLabel: string;
}

export interface SkipOrDeleteModalProps {
  target: SkipOrDeleteTarget | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (payload: {
    mode: SkipOrDeleteMode;
    reason?: string;
  }) => Promise<void>;
}

export function SkipOrDeleteModal({
  target,
  open,
  onOpenChange,
  onConfirm,
}: SkipOrDeleteModalProps): JSX.Element {
  const reasonId = useId();
  const [mode, setMode] = useState<SkipOrDeleteMode>('SKIP_MONTH');
  const [reason, setReason] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMode('SKIP_MONTH');
      setReason('');
      setError(null);
      setIsSubmitting(false);
    }
  }, [open, target?.itemId]);

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault();
    if (!target) return;

    setIsSubmitting(true);
    setError(null);

    try {
      await onConfirm({
        mode,
        reason:
          mode === 'SKIP_MONTH' && reason.trim().length > 0
            ? reason.trim()
            : undefined,
      });
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível concluir a ação. Tente novamente.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const kindNoun = target?.kind === 'INCOME' ? 'entrada' : 'saída';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[90vh] max-w-[calc(100vw-2rem)] overflow-x-hidden overflow-y-auto sm:max-w-[480px]"
        data-testid="skip-or-delete-modal"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarOff
              aria-hidden="true"
              className="text-destructive h-5 w-5"
            />
            Remover {kindNoun}
          </DialogTitle>
          <DialogDescription>
            {target ? (
              <>
                <strong>{target.title}</strong> ({formatCurrency(target.amount)})
                em <strong>{target.periodLabel}</strong>. Deseja remover apenas
                deste mês ou excluir o lançamento completo?
              </>
            ) : (
              ''
            )}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex min-w-0 flex-col gap-3">
          {/* Opção 1: Apenas neste mês */}
          <button
            type="button"
            onClick={() => setMode('SKIP_MONTH')}
            data-testid="skip-mode-month"
            className={cn(
              'flex flex-col gap-1 rounded-lg border p-3 text-left transition-colors',
              mode === 'SKIP_MONTH'
                ? 'border-primary bg-primary/10'
                : 'border-border hover:bg-muted/40',
            )}
          >
            <span className="text-sm font-semibold">
              Remover apenas neste mês ({target?.periodLabel})
            </span>
            <span className="text-muted-foreground text-xs">
              Dispensa só esta ocorrência sem apagar os próximos meses. Ela fica
              registrada em &ldquo;Dispensadas neste mês&rdquo; e pode ser
              restaurada depois.
            </span>
          </button>

          {mode === 'SKIP_MONTH' ? (
            <div className="flex flex-col gap-1.5 pl-1">
              <Label htmlFor={reasonId} className="text-xs">
                Motivo (opcional)
              </Label>
              <Input
                id={reasonId}
                type="text"
                maxLength={255}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Ex: Isenção este mês, serviço suspenso"
                data-testid="skip-reason-input"
              />
            </div>
          ) : null}

          {/* Opção 2: Excluir lançamento completo */}
          <button
            type="button"
            onClick={() => setMode('DELETE_ALL')}
            data-testid="skip-mode-all"
            className={cn(
              'flex flex-col gap-1 rounded-lg border p-3 text-left transition-colors',
              mode === 'DELETE_ALL'
                ? 'border-destructive bg-destructive/10'
                : 'border-border hover:bg-muted/40',
            )}
          >
            <span className="text-destructive text-sm font-semibold">
              Excluir lançamento completo (este e futuros)
            </span>
            <span className="text-muted-foreground text-xs">
              Equivale à exclusão na tela Lançamentos: remove as parcelas
              pendentes futuras e preserva o que já foi efetivado no passado.
            </span>
          </button>

          {error ? (
            <p
              role="alert"
              className="text-destructive text-xs font-medium"
              data-testid="skip-or-delete-error"
            >
              {error}
            </p>
          ) : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row-reverse">
            <Button
              type="submit"
              variant={mode === 'DELETE_ALL' ? 'destructive' : 'default'}
              disabled={isSubmitting}
              data-testid="skip-or-delete-confirm"
              className="w-full sm:w-auto"
            >
              {isSubmitting ? (
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              ) : mode === 'DELETE_ALL' ? (
                <Trash2 aria-hidden="true" className="h-4 w-4" />
              ) : (
                <CalendarOff aria-hidden="true" className="h-4 w-4" />
              )}
              {mode === 'DELETE_ALL'
                ? 'Excluir lançamento'
                : 'Dispensar neste mês'}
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
