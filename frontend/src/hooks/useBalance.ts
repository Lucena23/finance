/**
 * useBalance.ts — Hook de saldo mensal, ajuste auditável e virada de mês (v1.5.0).
 *
 * Escuta eventos customizados (`balance-updated` e `payment-undone`) para manter
 * o saldo real e previsto sempre sincronizados após pagamentos, recebimentos ou ajustes.
 */

import { useCallback, useEffect, useState } from 'react';

import { ApiError, balanceApi, type BalanceSummary } from '@/lib/api';
import type { RolloverAction } from '@/lib/constants';

export interface UseBalanceResult {
  summary: BalanceSummary | null;
  isLoading: boolean;
  error: string | null;
  isMutating: boolean;
  refetch: () => Promise<void>;
  adjustBalance: (payload: {
    newBalance: number;
    month?: number;
    year?: number;
    notes?: string;
  }) => Promise<BalanceSummary>;
  confirmRollover: (payload: {
    action: RolloverAction;
    customBalance?: number;
    month?: number;
    year?: number;
  }) => Promise<BalanceSummary>;
}

export function useBalance(month?: number, year?: number): UseBalanceResult {
  const [summary, setSummary] = useState<BalanceSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isMutating, setIsMutating] = useState<boolean>(false);

  const fetchSummary = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await balanceApi.summary(
        month && year ? { month, year } : undefined,
      );
      setSummary(data);
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Não foi possível carregar o saldo do mês.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    void fetchSummary();
  }, [fetchSummary]);

  useEffect(() => {
    const handleSync = (): void => {
      void fetchSummary();
    };
    window.addEventListener('balance-updated', handleSync);
    window.addEventListener('payment-undone', handleSync);
    return () => {
      window.removeEventListener('balance-updated', handleSync);
      window.removeEventListener('payment-undone', handleSync);
    };
  }, [fetchSummary]);

  const adjustBalance = useCallback(
    async (payload: {
      newBalance: number;
      month?: number;
      year?: number;
      notes?: string;
    }): Promise<BalanceSummary> => {
      setIsMutating(true);
      try {
        const updated = await balanceApi.adjust(payload);
        setSummary(updated);
        window.dispatchEvent(new CustomEvent('balance-updated'));
        return updated;
      } finally {
        setIsMutating(false);
      }
    },
    [],
  );

  const confirmRollover = useCallback(
    async (payload: {
      action: RolloverAction;
      customBalance?: number;
      month?: number;
      year?: number;
    }): Promise<BalanceSummary> => {
      setIsMutating(true);
      try {
        const updated = await balanceApi.rollover(payload);
        setSummary(updated);
        window.dispatchEvent(new CustomEvent('balance-updated'));
        return updated;
      } finally {
        setIsMutating(false);
      }
    },
    [],
  );

  return {
    summary,
    isLoading,
    error,
    isMutating,
    refetch: fetchSummary,
    adjustBalance,
    confirmRollover,
  };
}
