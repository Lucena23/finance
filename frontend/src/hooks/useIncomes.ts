/**
 * useIncomes.ts — Hook de gestão de receitas (v1.5.0).
 *
 * Encapsula o consumo de GET /incomes e as operações de exclusão e
 * encerramento de recorrência, com atualização otimista e rollback.
 * Suporta `enabled` para evitar fetch desnecessário na aba de Saídas.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiError, incomesApi, type Income } from '@/lib/api';
import { IncomeRecurrenceStatus, type IncomeType } from '@/lib/constants';

export interface IncomeFilters {
  type?: IncomeType;
  categoryId?: string;
  /** Quando false, não dispara fetch automático ao montar (default: true). */
  enabled?: boolean;
}

export interface UseIncomesResult {
  incomes: Income[];
  total: number;
  isLoading: boolean;
  error: string | null;
  pendingIds: ReadonlySet<string>;
  refetch: () => Promise<void>;
  remove: (id: string) => Promise<void>;
  cancelRecurrence: (id: string) => Promise<void>;
}

export function useIncomes(filters?: IncomeFilters): UseIncomesResult {
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [total, setTotal] = useState<number>(0);
  const enabled = filters?.enabled ?? true;
  const [isLoading, setIsLoading] = useState<boolean>(enabled);
  const [error, setError] = useState<string | null>(null);
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(
    () => new Set<string>(),
  );

  const snapshotRef = useRef<Income[]>([]);

  const type = filters?.type;
  const categoryId = filters?.categoryId;

  const fetchIncomes = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await incomesApi.list({ type, categoryId, limit: 500 });
      setIncomes(response.data);
      setTotal(response.total);
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Não foi possível carregar as receitas.';
      setError(message);
      setIncomes([]);
      setTotal(0);
    } finally {
      setIsLoading(false);
    }
  }, [type, categoryId]);

  useEffect(() => {
    if (!enabled) {
      setIsLoading(false);
      return;
    }
    void fetchIncomes();
  }, [enabled, fetchIncomes]);

  const setPending = useCallback((id: string, isPending: boolean): void => {
    setPendingIds((current) => {
      const next = new Set(current);
      if (isPending) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }, []);

  const runOptimistic = useCallback(
    async (
      id: string,
      optimistic: (current: Income[]) => Income[],
      request: () => Promise<unknown>,
    ): Promise<void> => {
      snapshotRef.current = incomes;
      setError(null);
      setPending(id, true);
      setIncomes((current) => optimistic(current));

      try {
        await request();
      } catch (err) {
        setIncomes(snapshotRef.current);
        const message =
          err instanceof ApiError
            ? err.message
            : 'Não foi possível concluir a operação.';
        setError(message);
        throw err;
      } finally {
        setPending(id, false);
      }
    },
    [incomes, setPending],
  );

  const remove = useCallback(
    async (id: string): Promise<void> => {
      await runOptimistic(
        id,
        (current) => current.filter((income) => income.id !== id),
        () => incomesApi.remove(id),
      );
    },
    [runOptimistic],
  );

  const cancelRecurrence = useCallback(
    async (id: string): Promise<void> => {
      await runOptimistic(
        id,
        (current) =>
          current.map((income) =>
            income.id === id
              ? { ...income, statusRecurrence: IncomeRecurrenceStatus.CANCELLED }
              : income,
          ),
        () => incomesApi.cancelRecurrence(id),
      );
    },
    [runOptimistic],
  );

  return {
    incomes,
    total,
    isLoading,
    error,
    pendingIds,
    refetch: fetchIncomes,
    remove,
    cancelRecurrence,
  };
}
