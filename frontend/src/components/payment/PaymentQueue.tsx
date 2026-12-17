/**
 * PaymentQueue.tsx — Fila de Pagamentos com agrupamento visual por urgência
 * (TAREFA 38).
 *
 * Tela operacional principal do produto. Consome GET /payment-items/queue e
 * apresenta os itens pendentes em três agrupamentos hierárquicos fixos
 * (RN-06 / §8.5):
 *   🔴 Em atraso      — dueDate < hoje.
 *   🟠 Mês atual      — vencimento dentro do mês corrente.
 *   🔵 A vencer futuro — meses seguintes.
 *
 * A ordenação dentro de cada grupo (dueDate ASC) é responsabilidade do
 * backend; o componente apenas preserva a ordem recebida.
 *
 * TAREFA 13: cada item já chega com o badge do pagador (`paidBy`) hidratado
 * pelo backend em uma única query (sem N+1), permitindo exibição imediata.
 *
 * Estados tratados:
 *  - Carregando: skeleton de feedback.
 *  - Erro: mensagem com ação de tentar novamente.
 *  - Vazio: estado vazio amigável (nenhuma pendência).
 *
 * REGRA (§8.1): proibido o uso de `any`. Tipos explícitos em todo o módulo.
 */

import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronDown, Plus, RefreshCw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { usePaymentQueue } from '@/hooks/usePaymentQueue';
import type { PaymentItemWithPayer } from '@/lib/api';
import { cn } from '@/lib/cn';
import { QueueGroup } from '@/lib/constants';
import { formatCurrency } from '@/lib/utils';

import { PaymentCard } from './PaymentCard';

/**
 * Metadados visuais de cada agrupamento de urgência.
 */
interface QueueGroupMeta {
  /** Identificador do grupo (espelho do contrato da API). */
  key: QueueGroup;
  /** Rótulo exibido no cabeçalho do grupo. */
  label: string;
  /** Emoji indicador de urgência. */
  emoji: string;
  /** Classe de cor do texto do cabeçalho. */
  textClass: string;
  /** Classe de cor da barra lateral / borda do grupo. */
  accentClass: string;
  /** Classe de cor de fundo suave harmonizada com Dark Mode. */
  headerBgClass: string;
  /** Classe de fundo do contador de itens. */
  badgeBgClass: string;
}

/**
 * Ordem hierárquica fixa dos agrupamentos (atraso → mês atual → futuros).
 */
const GROUP_META: readonly QueueGroupMeta[] = [
  {
    key: QueueGroup.OVERDUE,
    label: 'Em atraso',
    emoji: '🔴',
    textClass: 'text-red-400',
    accentClass: 'border-l-red-500',
    headerBgClass: 'border border-red-500/30 bg-red-500/10',
    badgeBgClass: 'bg-red-500/20',
  },
  {
    key: QueueGroup.CURRENT_MONTH,
    label: 'Mês atual',
    emoji: '🔵',
    textClass: 'text-sky-300',
    accentClass: 'border-l-sky-500',
    headerBgClass: 'border border-sky-500/30 bg-sky-500/10',
    badgeBgClass: 'bg-sky-500/20',
  },
  {
    key: QueueGroup.UPCOMING,
    label: 'A vencer',
    emoji: '🟣',
    textClass: 'text-violet-300',
    accentClass: 'border-l-violet-500',
    headerBgClass: 'border border-violet-500/30 bg-violet-500/10',
    badgeBgClass: 'bg-violet-500/20',
  },
] as const;

interface PaymentQueueProps {
  month?: number;
  year?: number;
  hideUpcoming?: boolean;
  onSelectItem?: (item: PaymentItemWithPayer) => void;
  onOpenCreateExpense?: () => void;
  onSkipOrDelete?: (item: PaymentItemWithPayer) => void;
}

export function PaymentQueue({
  month,
  year,
  hideUpcoming,
  onSelectItem,
  onOpenCreateExpense,
  onSkipOrDelete,
}: PaymentQueueProps): JSX.Element {
  const { overdue, currentMonth, upcoming, isEmpty, isLoading, error, refetch } =
    usePaymentQueue({ month, year });
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (key: string): void => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    const handleUndone = () => { void refetch(); };
    window.addEventListener('payment-undone', handleUndone);
    return () => window.removeEventListener('payment-undone', handleUndone);
  }, [refetch]);

  const groups: Record<QueueGroup, PaymentItemWithPayer[]> = {
    [QueueGroup.OVERDUE]: overdue,
    [QueueGroup.CURRENT_MONTH]: currentMonth,
    [QueueGroup.UPCOMING]: upcoming,
  };

  // ── Estado de carregamento ────────────────────────────────────────────
  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col gap-3"
        data-testid="payment-queue-loading"
      >
        <span className="sr-only">Carregando fila de pagamentos…</span>
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="bg-muted h-20 w-full animate-pulse rounded-lg"
          />
        ))}
      </div>
    );
  }

  // ── Estado de erro ────────────────────────────────────────────────────
  if (error) {
    return (
      <Card
        role="alert"
        className="border-destructive/40"
        data-testid="payment-queue-error"
      >
        <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
          <AlertCircle aria-hidden="true" className="text-destructive h-8 w-8" />
          <p className="text-sm font-medium">{error}</p>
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

  // ── Estado vazio ──────────────────────────────────────────────────────
  if (isEmpty) {
    return (
      <Card data-testid="payment-queue-empty">
        <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
          <CheckCircle2
            aria-hidden="true"
            className="h-10 w-10 text-emerald-500"
          />
          <div className="flex flex-col gap-1">
            <p className="text-base font-semibold">Nenhuma pendência 🎉</p>
            <p className="text-muted-foreground text-sm">
              Você não possui contas pendentes no momento. Tudo em dia!
            </p>
          </div>
          {onOpenCreateExpense ? (
            <Button
              type="button"
              size="sm"
              onClick={onOpenCreateExpense}
              className="mt-1 gap-1.5 font-semibold"
            >
              <Plus aria-hidden="true" className="h-4 w-4" />
              Nova Despesa
            </Button>
          ) : null}
        </CardContent>
      </Card>
    );
  }

  // ── Fila com agrupamentos ─────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-6" data-testid="payment-queue">
      {GROUP_META.filter(meta => !hideUpcoming || meta.key !== QueueGroup.UPCOMING).map((meta) => {
        const items = groups[meta.key];

        // Grupos vazios não são renderizados (evita cabeçalhos órfãos).
        if (items.length === 0) {
          return null;
        }

        const isCollapsed = Boolean(collapsedGroups[meta.key]);
        const groupTotal = items.reduce(
          (sum, item) => sum + item.expectedAmount,
          0,
        );

        return (
          <section
            key={meta.key}
            aria-label={`${meta.label} (${items.length})`}
            data-testid={`payment-queue-group-${meta.key}`}
            className="flex flex-col gap-3"
          >
            <button
              type="button"
              onClick={() => toggleGroup(meta.key)}
              aria-expanded={!isCollapsed}
              className={cn(
                'flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                meta.headerBgClass,
              )}
            >
              <h2
                className={cn(
                  'flex min-w-0 items-center gap-2 text-sm font-semibold',
                  meta.textClass,
                )}
              >
                <span aria-hidden="true">{meta.emoji}</span>
                <span className="truncate">{meta.label}</span>
              </h2>
              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={cn(
                    'text-xs font-bold tabular-nums sm:text-sm',
                    meta.textClass,
                  )}
                  data-testid={`payment-queue-group-total-${meta.key}`}
                >
                  {formatCurrency(groupTotal)}
                </span>
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums',
                    meta.badgeBgClass,
                    meta.textClass,
                  )}
                >
                  {items.length}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    'h-4 w-4 transition-transform duration-200',
                    meta.textClass,
                    isCollapsed && '-rotate-90',
                  )}
                />
              </div>
            </button>

            {!isCollapsed ? (
              <ul className="flex flex-col gap-2">
                {items.map((item) => (
                  <li key={item.id}>
                    <PaymentCard
                      item={item}
                      urgency={meta.key}
                      accentClass={meta.accentClass}
                      onSelect={onSelectItem}
                      onSkipOrDelete={onSkipOrDelete}
                    />
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
