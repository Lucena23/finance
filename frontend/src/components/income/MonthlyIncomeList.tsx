/**
 * MonthlyIncomeList.tsx — Lista de entradas a receber e recebidas no mês (v1.5.0).
 *
 * Exibida na tela Pagamentos (/queue), permite confirmar o recebimento com 1 toque
 * (ajustando o valor efetivamente recebido se necessário) ou desfazer um recebimento,
 * mantendo o saldo mensal sincronizado.
 */

import {
  ArrowDownLeft,
  CalendarOff,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useId, useState } from 'react';

import {
  SkipOrDeleteModal,
  type SkipOrDeleteMode,
  type SkipOrDeleteTarget,
} from '@/components/payment/SkipOrDeleteModal';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
import {
  ApiError,
  incomeItemsApi,
  incomesApi,
  type IncomeItemWithDetails,
  type MonthlyIncomeItems,
} from '@/lib/api';
import { cn } from '@/lib/cn';
import { IncomeType, Role } from '@/lib/constants';
import { formatCurrency, formatDate, parseCurrencyToCents } from '@/lib/utils';

export interface MonthlyIncomeListProps {
  month: number;
  year: number;
  reloadKey?: number;
  onChanged?: () => void;
  onOpenCreateIncome?: () => void;
}

export function MonthlyIncomeList({
  month,
  year,
  reloadKey = 0,
  onChanged,
  onOpenCreateIncome,
}: MonthlyIncomeListProps): JSX.Element {
  const { user } = useAuth();
  const { hasPremiumAccess, openPremiumModal } = usePlan();
  const amountFieldId = useId();
  const notesFieldId = useId();

  const [data, setData] = useState<MonthlyIncomeItems>({
    pending: [],
    received: [],
    skipped: [],
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showReceived, setShowReceived] = useState<boolean>(false);
  const [showSkipped, setShowSkipped] = useState<boolean>(false);
  const [skipTarget, setSkipTarget] = useState<SkipOrDeleteTarget | null>(null);

  const [receivingItem, setReceivingItem] =
    useState<IncomeItemWithDetails | null>(null);
  const [receivedInput, setReceivedInput] = useState<string>('');
  const [notesInput, setNotesInput] = useState<string>('');
  const [modalError, setModalError] = useState<string | null>(null);

  const isReadOnlyMember = user?.role === Role.MEMBER && !hasPremiumAccess;

  const fetchItems = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await incomeItemsApi.listMonth({ month, year });
      setData(response);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível carregar as entradas do mês.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    void fetchItems();
  }, [fetchItems, reloadKey]);

  const openReceiveDialog = (item: IncomeItemWithDetails): void => {
    if (isReadOnlyMember) {
      openPremiumModal('FAMILY_PLAN_EXPIRED');
      return;
    }
    setReceivingItem(item);
    setReceivedInput(
      (Math.trunc(item.expectedAmount) / 100).toFixed(2).replace('.', ','),
    );
    setNotesInput('');
    setModalError(null);
  };

  const handleConfirmReceive = async (
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault();
    if (!receivingItem) return;

    const amountCents = parseCurrencyToCents(receivedInput);
    if (amountCents <= 0) {
      setModalError('Informe um valor recebido maior que zero.');
      return;
    }

    setBusyId(receivingItem.id);
    setModalError(null);

    try {
      await incomeItemsApi.receive(receivingItem.id, {
        receivedAmount: amountCents,
        notes: notesInput.trim().length > 0 ? notesInput.trim() : undefined,
      });
      setReceivingItem(null);
      window.dispatchEvent(new CustomEvent('balance-updated'));
      onChanged?.();
      await fetchItems();
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) {
        setReceivingItem(null);
        openPremiumModal(err.feature ?? 'FAMILY_PLAN_EXPIRED');
        return;
      }
      setModalError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível confirmar o recebimento.',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleUndoReceive = async (
    item: IncomeItemWithDetails,
  ): Promise<void> => {
    if (isReadOnlyMember) {
      openPremiumModal('FAMILY_PLAN_EXPIRED');
      return;
    }
    setBusyId(item.id);
    setError(null);
    try {
      await incomeItemsApi.undoReceive(item.id);
      window.dispatchEvent(new CustomEvent('balance-updated'));
      onChanged?.();
      await fetchItems();
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) {
        openPremiumModal(err.feature ?? 'FAMILY_PLAN_EXPIRED');
        return;
      }
      setError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível desfazer o recebimento.',
      );
    } finally {
      setBusyId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-muted/50 h-14 w-full animate-pulse rounded-lg" />
    );
  }

  const totalPending = data.pending.reduce(
    (sum, item) => sum + item.expectedAmount,
    0,
  );
  const totalReceived = data.received.reduce(
    (sum, item) => sum + (item.receivedAmount ?? item.expectedAmount),
    0,
  );

  const openSkipDialog = (item: IncomeItemWithDetails): void => {
    if (isReadOnlyMember) {
      openPremiumModal('FAMILY_PLAN_EXPIRED');
      return;
    }
    setSkipTarget({
      itemId: item.id,
      parentId: item.incomeId,
      title: item.income.title,
      amount: item.expectedAmount,
      kind: 'INCOME',
      periodLabel: `${String(month).padStart(2, '0')}/${year}`,
    });
  };

  const handleConfirmSkipOrDelete = async ({
    mode,
    reason,
  }: {
    mode: SkipOrDeleteMode;
    reason?: string;
  }): Promise<void> => {
    if (!skipTarget) return;
    try {
      if (mode === 'SKIP_MONTH') {
        await incomeItemsApi.skip(skipTarget.itemId, { reason });
      } else {
        await incomesApi.remove(skipTarget.parentId);
      }
      window.dispatchEvent(new CustomEvent('balance-updated'));
      onChanged?.();
      await fetchItems();
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) {
        setSkipTarget(null);
        openPremiumModal(err.feature ?? 'FAMILY_PLAN_EXPIRED');
        return;
      }
      throw err;
    }
  };

  const handleRestoreSkipped = async (
    item: IncomeItemWithDetails,
  ): Promise<void> => {
    if (isReadOnlyMember) {
      openPremiumModal('FAMILY_PLAN_EXPIRED');
      return;
    }
    setBusyId(item.id);
    setError(null);
    try {
      await incomeItemsApi.restore(item.id);
      window.dispatchEvent(new CustomEvent('balance-updated'));
      onChanged?.();
      await fetchItems();
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) {
        openPremiumModal(err.feature ?? 'FAMILY_PLAN_EXPIRED');
        return;
      }
      setError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível restaurar o recebimento.',
      );
    } finally {
      setBusyId(null);
    }
  };

  const skippedItems = data.skipped ?? [];

  if (
    data.pending.length === 0 &&
    data.received.length === 0 &&
    skippedItems.length === 0
  ) {
    return (
      <div
        data-testid="monthly-income-empty"
        className="border-border bg-card/50 flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs"
      >
        <span className="text-muted-foreground flex items-center gap-2">
          <ArrowDownLeft
            aria-hidden="true"
            className="h-4 w-4 text-emerald-400"
          />
          Nenhuma entrada prevista para este mês.
        </span>
        {onOpenCreateIncome ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs text-emerald-400 hover:text-emerald-300"
            onClick={onOpenCreateIncome}
          >
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
            Adicionar
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <section className="flex flex-col gap-3" data-testid="monthly-income-list">
      {error ? (
        <p role="alert" className="text-destructive text-xs font-medium">
          {error}
        </p>
      ) : null}

      {/* Entradas a Receber */}
      {data.pending.length > 0 ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-emerald-300">
            <span className="flex items-center gap-2 text-sm font-semibold">
              <ArrowDownLeft aria-hidden="true" className="h-4 w-4" />
              Entradas a Receber
            </span>
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="tabular-nums">
                {formatCurrency(totalPending)}
              </span>
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5">
                {data.pending.length}
              </span>
            </div>
          </div>

          <ul className="flex flex-col gap-2">
            {data.pending.map((item) => {
              const isItemBusy = busyId === item.id;
              return (
                <li key={item.id}>
                  <Card data-testid="monthly-income-pending-card">
                    <CardContent className="flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                      <div className="flex min-w-0 flex-col gap-1">
                        <span className="break-words text-sm font-semibold sm:truncate">
                          {item.income.title}
                          {item.income.type === IncomeType.INSTALLMENT &&
                          item.totalInstallments > 1
                            ? ` (${item.installmentNumber}/${item.totalInstallments})`
                            : ''}
                        </span>
                        <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              aria-hidden="true"
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{
                                backgroundColor: item.income.category.color,
                              }}
                            />
                            <span>{item.income.category.name}</span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="whitespace-nowrap">
                            Previsto: {formatDate(item.dueDate)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-2 sm:shrink-0 sm:justify-end sm:border-0 sm:pt-0">
                        <span className="text-sm font-bold text-emerald-400 tabular-nums">
                          +{formatCurrency(item.expectedAmount)}
                        </span>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            disabled={isItemBusy}
                            onClick={() => openReceiveDialog(item)}
                            data-testid="income-item-receive-button"
                            className="h-7 bg-emerald-600 px-2.5 text-xs font-semibold text-white hover:bg-emerald-500"
                          >
                            {isItemBusy ? (
                              <Loader2
                                aria-hidden="true"
                                className="h-3.5 w-3.5 animate-spin"
                              />
                            ) : (
                              <CheckCircle2
                                aria-hidden="true"
                                className="h-3.5 w-3.5"
                              />
                            )}
                            Receber
                          </Button>
                          <button
                            type="button"
                            aria-label={`Remover ou dispensar ${item.income.title}`}
                            title="Dispensar neste mês ou excluir"
                            disabled={isItemBusy}
                            onClick={() => openSkipDialog(item)}
                            data-testid="income-item-skip-button"
                            className="text-muted-foreground hover:bg-destructive/15 hover:text-destructive rounded p-1 transition-colors"
                          >
                            <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {/* Entradas Recebidas (recolhível) */}
      {data.received.length > 0 ? (
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => setShowReceived((prev) => !prev)}
            aria-expanded={showReceived}
            className="border-border bg-muted/40 text-muted-foreground hover:text-foreground flex w-full items-center justify-between rounded-md border px-3 py-2 text-left text-xs font-semibold transition-colors"
          >
            <span>Entradas recebidas neste mês ({data.received.length})</span>
            <span className="flex items-center gap-2">
              <span className="text-emerald-400 tabular-nums">
                +{formatCurrency(totalReceived)}
              </span>
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  'h-4 w-4 transition-transform',
                  !showReceived && '-rotate-90',
                )}
              />
            </span>
          </button>

          {showReceived ? (
            <ul className="flex flex-col gap-2">
              {data.received.map((item) => {
                const isItemBusy = busyId === item.id;
                const amount = item.receivedAmount ?? item.expectedAmount;
                return (
                  <li key={item.id}>
                    <Card className="opacity-85">
                      <CardContent className="flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <span className="break-words text-sm font-medium sm:truncate">
                            {item.income.title}
                          </span>
                          <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                            {item.receivedBy ? (
                              <span>Por {item.receivedBy.name}</span>
                            ) : null}
                            {item.receivedBy && item.receivedAt ? (
                              <span aria-hidden="true">·</span>
                            ) : null}
                            {item.receivedAt ? (
                              <span className="whitespace-nowrap">
                                em {formatDate(item.receivedAt)}
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-2 sm:shrink-0 sm:justify-end sm:border-0 sm:pt-0">
                          <span className="text-sm font-semibold text-emerald-400 tabular-nums">
                            +{formatCurrency(amount)}
                          </span>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isItemBusy}
                            onClick={() => void handleUndoReceive(item)}
                            data-testid="income-item-undo-button"
                            className="h-7 px-2 text-xs"
                          >
                            <RotateCcw
                              aria-hidden="true"
                              className="h-3.5 w-3.5"
                            />
                            Desfazer
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      ) : null}

      {/* Entradas Dispensadas neste mês (recolhível) */}
      {skippedItems.length > 0 ? (
        <div
          className="flex flex-col gap-2"
          data-testid="monthly-income-skipped-section"
        >
          <button
            type="button"
            onClick={() => setShowSkipped((prev) => !prev)}
            aria-expanded={showSkipped}
            className="flex w-full items-center justify-between rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-left text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/15"
          >
            <span className="flex items-center gap-2">
              <CalendarOff aria-hidden="true" className="h-3.5 w-3.5" />
              Entradas dispensadas neste mês ({skippedItems.length})
            </span>
            <ChevronDown
              aria-hidden="true"
              className={cn(
                'h-4 w-4 transition-transform',
                !showSkipped && '-rotate-90',
              )}
            />
          </button>

          {showSkipped ? (
            <ul className="flex flex-col gap-2">
              {skippedItems.map((item) => {
                const isItemBusy = busyId === item.id;
                return (
                  <li key={item.id}>
                    <Card className="border-rose-500/25 bg-rose-500/5">
                      <CardContent className="flex items-center justify-between gap-3 p-3">
                        <div className="flex min-w-0 flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-muted-foreground truncate text-sm font-medium line-through">
                              {item.income.title}
                            </span>
                            <span className="rounded-full border border-rose-500/40 bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-rose-300">
                              Excluída neste mês
                            </span>
                          </div>
                          <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-[11px]">
                            <span>Previsto: {formatDate(item.dueDate)}</span>
                            {item.skippedBy ? (
                              <span>
                                · Dispensada por {item.skippedBy.name}
                              </span>
                            ) : null}
                            {item.skippedReason ? (
                              <span>· Motivo: {item.skippedReason}</span>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-muted-foreground text-xs font-semibold tabular-nums line-through">
                            +{formatCurrency(item.expectedAmount)}
                          </span>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isItemBusy}
                            onClick={() => void handleRestoreSkipped(item)}
                            data-testid="income-item-restore-button"
                            className="h-7 px-2 text-xs"
                          >
                            <RotateCcw
                              aria-hidden="true"
                              className="h-3.5 w-3.5"
                            />
                            Restaurar
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      ) : null}

      <SkipOrDeleteModal
        target={skipTarget}
        open={Boolean(skipTarget)}
        onOpenChange={(open) => {
          if (!open) setSkipTarget(null);
        }}
        onConfirm={handleConfirmSkipOrDelete}
      />

      {/* Dialog de confirmação rápida de recebimento */}
      <Dialog
        open={Boolean(receivingItem)}
        onOpenChange={(open) => {
          if (!open) setReceivingItem(null);
        }}
      >
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Confirmar Recebimento</DialogTitle>
            <DialogDescription>
              {receivingItem
                ? `Confirme ou ajuste o valor recebido de "${receivingItem.income.title}".`
                : ''}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmReceive} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={amountFieldId}>Valor recebido (R$)</Label>
              <Input
                id={amountFieldId}
                type="text"
                inputMode="decimal"
                value={receivedInput}
                onChange={(event) => setReceivedInput(event.target.value)}
                data-testid="receive-income-amount-input"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor={notesFieldId}>Observação (opcional)</Label>
              <Input
                id={notesFieldId}
                type="text"
                value={notesInput}
                onChange={(event) => setNotesInput(event.target.value)}
                placeholder="Ex: Caído via PIX"
              />
            </div>

            {modalError ? (
              <p role="alert" className="text-destructive text-xs font-medium">
                {modalError}
              </p>
            ) : null}

            <div className="flex flex-col gap-2 pt-1 sm:flex-row-reverse">
              <Button
                type="submit"
                disabled={Boolean(busyId)}
                className="bg-emerald-600 text-white hover:bg-emerald-500"
                data-testid="receive-income-confirm-button"
              >
                Confirmar entrada no saldo
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={Boolean(busyId)}
                onClick={() => setReceivingItem(null)}
              >
                Cancelar
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
