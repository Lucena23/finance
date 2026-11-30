/**
 * IncomeCard.tsx — Card compacto de exibição e ações de uma receita (v1.5.0).
 */

import {
  Ban,
  CalendarClock,
  Layers,
  Pencil,
  Repeat,
  Trash2,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import type { Category, Income } from '@/lib/api';
import { cn } from '@/lib/cn';
import { IncomeRecurrenceStatus, IncomeType } from '@/lib/constants';
import { formatCurrency, formatDate } from '@/lib/utils';

export interface IncomeCardProps {
  income: Income;
  category?: Category;
  isBusy?: boolean;
  onEdit?: (income: Income) => void;
  onDelete?: (income: Income) => void;
  onCancelRecurrence?: (income: Income) => void;
}

const TYPE_LABEL: Record<IncomeType, string> = {
  [IncomeType.SINGLE]: 'Avulsa',
  [IncomeType.INSTALLMENT]: 'Parcelada',
  [IncomeType.RECURRENT]: 'Recorrente',
};

function normalizeIncomeType(value: unknown): IncomeType {
  if (
    value === IncomeType.SINGLE ||
    value === IncomeType.INSTALLMENT ||
    value === IncomeType.RECURRENT
  ) {
    return value;
  }
  return IncomeType.SINGLE;
}

function TypeIcon({ type }: { type: IncomeType }): JSX.Element {
  if (type === IncomeType.RECURRENT) {
    return <Repeat aria-hidden="true" className="h-3.5 w-3.5" />;
  }
  if (type === IncomeType.INSTALLMENT) {
    return <Layers aria-hidden="true" className="h-3.5 w-3.5" />;
  }
  return <CalendarClock aria-hidden="true" className="h-3.5 w-3.5" />;
}

export function IncomeCard({
  income,
  category,
  isBusy = false,
  onEdit,
  onDelete,
  onCancelRecurrence,
}: IncomeCardProps): JSX.Element {
  const normalizedType = normalizeIncomeType(income.type);
  const isRecurrent = normalizedType === IncomeType.RECURRENT;
  const isRecurrenceCancelled =
    income.statusRecurrence === IncomeRecurrenceStatus.CANCELLED;

  return (
    <Card
      data-testid="income-card"
      data-income-id={income.id}
      aria-busy={isBusy}
      className={cn(isBusy && 'opacity-80')}
    >
      <CardContent className="flex flex-col gap-2 p-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <span className="truncate text-sm font-semibold">
              {income.title}
            </span>

            <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
              {category ? (
                <span className="inline-flex items-center gap-1">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: category.color }}
                  />
                  {category.name}
                </span>
              ) : null}

              <span className="inline-flex items-center gap-1">
                <TypeIcon type={normalizedType} />
                {TYPE_LABEL[normalizedType]}
              </span>

              {isRecurrent ? (
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[11px] font-semibold',
                    isRecurrenceCancelled
                      ? 'bg-muted text-muted-foreground'
                      : 'bg-emerald-500/15 text-emerald-300',
                  )}
                >
                  {isRecurrenceCancelled ? 'Encerrada' : 'Ativa'}
                </span>
              ) : null}
            </div>

            {income.description ? (
              <p className="text-muted-foreground line-clamp-1 text-xs">
                {income.description}
              </p>
            ) : null}
          </div>

          <span className="shrink-0 text-sm font-bold text-emerald-400 tabular-nums">
            +{formatCurrency(income.totalAmount)}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <span className="text-muted-foreground text-[11px]">
            Criada em {formatDate(income.createdAt)}
          </span>

          <div className="flex flex-wrap items-center gap-1.5">
            {onEdit ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 px-2.5 text-xs"
                disabled={isBusy}
                onClick={() => onEdit(income)}
                data-testid="income-card-edit"
              >
                <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                Editar
              </Button>
            ) : null}

            {isRecurrent && !isRecurrenceCancelled && onCancelRecurrence ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 px-2.5 text-xs"
                disabled={isBusy}
                onClick={() => onCancelRecurrence(income)}
                data-testid="income-card-cancel-recurrence"
              >
                {isBusy ? (
                  <Spinner label="Encerrando recorrência…" />
                ) : (
                  <Ban aria-hidden="true" className="h-3.5 w-3.5" />
                )}
                Encerrar
              </Button>
            ) : null}

            {onDelete ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="h-7 px-2.5 text-xs"
                disabled={isBusy}
                onClick={() => onDelete(income)}
                data-testid="income-card-delete"
              >
                {isBusy ? (
                  <Spinner label="Excluindo receita…" />
                ) : (
                  <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                )}
                Excluir
              </Button>
            ) : null}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
