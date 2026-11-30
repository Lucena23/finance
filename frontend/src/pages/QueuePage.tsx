import { useCallback, useEffect, useMemo, useState } from 'react';
import { Crown, Lock, PencilLine, Plus, Wallet } from 'lucide-react';

import { AnimatedAdBanner } from '@/components/ads/AnimatedAdBanner';
import { BalanceAdjustModal } from '@/components/balance/BalanceAdjustModal';
import { ExpenseForm } from '@/components/expense/ExpenseForm';
import { IncomeForm } from '@/components/income/IncomeForm';
import { MonthlyIncomeList } from '@/components/income/MonthlyIncomeList';
import {
  MonthCarousel,
  getPeriodForOffset,
} from '@/components/payment/MonthCarousel';
import { PayDrawer } from '@/components/payment/PayDrawer';
import { PaymentHistory } from '@/components/payment/PaymentHistory';
import { PaymentQueue } from '@/components/payment/PaymentQueue';
import { LockedMonthOverlay } from '@/components/plan/LockedMonthOverlay';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { usePlan } from '@/contexts/PlanContext';
import { useAuth } from '@/hooks/useAuth';
import { useBalance } from '@/hooks/useBalance';
import { useCategories } from '@/hooks/useCategories';
import type { Category, PaymentItemWithPayer } from '@/lib/api';
import { cn } from '@/lib/cn';
import { CategoryType, Role } from '@/lib/constants';
import { formatCurrency } from '@/lib/utils';

/**
 * Página Pagamentos (Saídas e Entradas do mês selecionado).
 */
export function QueuePage(): JSX.Element {
  const { user } = useAuth();
  const { canViewPeriod, hasPremiumAccess, openPremiumModal } = usePlan();
  const { categories, refetch: refetchCategories } = useCategories();
  const [selectedItem, setSelectedItem] =
    useState<PaymentItemWithPayer | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [isCreateExpenseOpen, setIsCreateExpenseOpen] =
    useState<boolean>(false);
  const [isCreateIncomeOpen, setIsCreateIncomeOpen] = useState<boolean>(false);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState<boolean>(false);
  const [reloadKey, setReloadKey] = useState<number>(0);

  const isReadOnlyMember = user?.role === Role.MEMBER && !hasPremiumAccess;

  const [monthOffset, setMonthOffset] = useState(0);
  const { month: selectedMonth, year: selectedYear } =
    getPeriodForOffset(monthOffset);
  const isMonthUnlocked = canViewPeriod(selectedMonth, selectedYear);

  const {
    summary: balanceSummary,
    adjustBalance,
    refetch: refetchBalance,
  } = useBalance(selectedMonth, selectedYear);

  const expenseCategories = useMemo<Category[]>(
    () =>
      categories.filter(
        (cat) => (cat.type ?? CategoryType.EXPENSE) === CategoryType.EXPENSE,
      ),
    [categories],
  );

  const incomeCategories = useMemo<Category[]>(
    () => categories.filter((cat) => cat.type === CategoryType.INCOME),
    [categories],
  );

  const handleSelectItem = useCallback(
    (item: PaymentItemWithPayer): void => {
      if (user?.role === Role.MEMBER && !hasPremiumAccess) {
        openPremiumModal('FAMILY_PLAN_EXPIRED');
        return;
      }
      setSelectedItem(item);
      setIsDrawerOpen(true);
    },
    [user?.role, hasPremiumAccess, openPremiumModal],
  );

  const handleOpenChange = useCallback((open: boolean): void => {
    setIsDrawerOpen(open);
    if (!open) {
      setSelectedItem(null);
    }
  }, []);

  const handlePaid = useCallback((): void => {
    setReloadKey((current) => current + 1);
    window.dispatchEvent(new CustomEvent('balance-updated'));
  }, []);

  useEffect(() => {
    const handlePaymentUndone = (): void => {
      setReloadKey((current) => current + 1);
    };
    window.addEventListener('payment-undone', handlePaymentUndone);
    return () => {
      window.removeEventListener('payment-undone', handlePaymentUndone);
    };
  }, []);

  const handleMonthSelect = useCallback((offset: number): void => {
    setMonthOffset(offset);
  }, []);

  const handleOpenCreateExpense = useCallback((): void => {
    if (isReadOnlyMember) {
      openPremiumModal('FAMILY_PLAN_EXPIRED');
      return;
    }
    setIsCreateExpenseOpen(true);
  }, [isReadOnlyMember, openPremiumModal]);

  const handleOpenCreateIncome = useCallback((): void => {
    if (isReadOnlyMember) {
      openPremiumModal('FAMILY_PLAN_EXPIRED');
      return;
    }
    setIsCreateIncomeOpen(true);
  }, [isReadOnlyMember, openPremiumModal]);

  const handleOpenAdjustBalance = useCallback((): void => {
    if (isReadOnlyMember) {
      openPremiumModal('FAMILY_PLAN_EXPIRED');
      return;
    }
    setIsAdjustModalOpen(true);
  }, [isReadOnlyMember, openPremiumModal]);

  const handleExpenseCreated = useCallback((): void => {
    setIsCreateExpenseOpen(false);
    setReloadKey((current) => current + 1);
    void refetchBalance();
  }, [refetchBalance]);

  const handleIncomeCreated = useCallback((): void => {
    setIsCreateIncomeOpen(false);
    setReloadKey((current) => current + 1);
    void refetchBalance();
  }, [refetchBalance]);

  return (
    <section className="flex flex-col gap-4 pb-6">
      <header className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-bold tracking-tight">Pagamentos</h1>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleOpenCreateIncome}
              data-testid="queue-new-income-button"
              className={cn(
                'gap-1 font-semibold',
                isReadOnlyMember
                  ? 'border-amber-400 text-amber-400'
                  : 'border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10 hover:text-emerald-300',
              )}
            >
              {isReadOnlyMember ? (
                <Lock aria-hidden="true" className="h-3.5 w-3.5" />
              ) : (
                <Plus aria-hidden="true" className="h-4 w-4" />
              )}
              <span>Receita</span>
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={handleOpenCreateExpense}
              data-testid="queue-new-expense-button"
              className={cn(
                'gap-1 font-semibold shadow-sm',
                isReadOnlyMember &&
                  'border border-amber-400 bg-gradient-to-r from-amber-500 to-yellow-500 font-bold text-slate-950 hover:brightness-105',
              )}
            >
              {isReadOnlyMember ? (
                <Lock aria-hidden="true" className="h-3.5 w-3.5" />
              ) : (
                <Plus aria-hidden="true" className="h-4 w-4" />
              )}
              <span>Despesa</span>
              {isReadOnlyMember ? (
                <Crown aria-hidden="true" className="h-3.5 w-3.5" />
              ) : null}
            </Button>
          </div>
        </div>

        {/* Seletor de Meses compacto */}
        <MonthCarousel value={monthOffset} onSelect={handleMonthSelect} />

        {/* Banner de Ads apenas para contas gratuitas */}
        {!hasPremiumAccess && (
          <div className="py-1">
            <AnimatedAdBanner type="leaderboard" />
          </div>
        )}
      </header>

      {!isMonthUnlocked ? (
        <LockedMonthOverlay
          month={selectedMonth}
          year={selectedYear}
          variant="queue"
          onBackToCurrentMonth={() => setMonthOffset(0)}
        />
      ) : (
        <div className="flex flex-col gap-6">
          {/* Barra compacta de Saldo Real e Previsto do mês */}
          {balanceSummary ? (
            <div
              data-testid="queue-balance-bar"
              className="border-border bg-card flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 shadow-sm"
            >
              <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                <div className="flex items-center gap-2">
                  <Wallet
                    aria-hidden="true"
                    className="text-primary h-4 w-4 shrink-0"
                  />
                  <div className="flex flex-col">
                    <span className="text-muted-foreground text-[11px] font-medium">
                      Saldo Atual
                    </span>
                    <span
                      data-testid="queue-balance-current"
                      className={cn(
                        'text-sm font-bold tabular-nums',
                        balanceSummary.currentRealBalance >= 0
                          ? 'text-emerald-400'
                          : 'text-destructive',
                      )}
                    >
                      {formatCurrency(balanceSummary.currentRealBalance)}
                    </span>
                  </div>
                </div>

                <div className="border-border flex flex-col border-l pl-4">
                  <span className="text-muted-foreground text-[11px] font-medium">
                    Previsto Fim do Mês
                  </span>
                  <span
                    data-testid="queue-balance-projected"
                    className={cn(
                      'text-sm font-semibold tabular-nums',
                      balanceSummary.projectedEndOfMonthBalance >= 0
                        ? 'text-foreground'
                        : 'text-destructive',
                    )}
                  >
                    {formatCurrency(balanceSummary.projectedEndOfMonthBalance)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {balanceSummary.lastAdjustment ? (
                  <span
                    title={`Último ajuste por ${balanceSummary.lastAdjustment.adjustedBy.name}`}
                    className="text-muted-foreground hidden text-[11px] sm:inline"
                  >
                    Ajustado por {balanceSummary.lastAdjustment.adjustedBy.name}
                  </span>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleOpenAdjustBalance}
                  data-testid="queue-balance-adjust-button"
                  className="h-7 gap-1 px-2.5 text-xs"
                >
                  {isReadOnlyMember ? (
                    <Lock
                      aria-hidden="true"
                      className="h-3 w-3 text-amber-400"
                    />
                  ) : (
                    <PencilLine aria-hidden="true" className="h-3.5 w-3.5" />
                  )}
                  Ajustar
                </Button>
              </div>
            </div>
          ) : null}

          {/* Entradas do mês */}
          <MonthlyIncomeList
            month={selectedMonth}
            year={selectedYear}
            reloadKey={reloadKey}
            onChanged={() => void refetchBalance()}
            onOpenCreateIncome={handleOpenCreateIncome}
          />

          {/* Despesas pendentes */}
          <div className="flex flex-col gap-2">
            <PaymentQueue
              key={`queue-${reloadKey}-${monthOffset}`}
              month={selectedMonth}
              year={selectedYear}
              onSelectItem={handleSelectItem}
              onOpenCreateExpense={handleOpenCreateExpense}
              hideUpcoming={true}
            />
          </div>

          {/* Despesas pagas */}
          <div className="flex flex-col gap-3">
            <PaymentHistory
              key={`hist-${reloadKey}-${monthOffset}`}
              month={selectedMonth}
              year={selectedYear}
            />
          </div>
        </div>
      )}

      <PayDrawer
        item={selectedItem}
        open={isDrawerOpen}
        onOpenChange={handleOpenChange}
        onPaid={handlePaid}
      />

      {balanceSummary ? (
        <BalanceAdjustModal
          open={isAdjustModalOpen}
          onOpenChange={setIsAdjustModalOpen}
          currentRealBalance={balanceSummary.currentRealBalance}
          month={selectedMonth}
          year={selectedYear}
          lastAdjustment={balanceSummary.lastAdjustment}
          onAdjust={adjustBalance}
        />
      ) : null}

      <Dialog open={isCreateExpenseOpen} onOpenChange={setIsCreateExpenseOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Nova Despesa</DialogTitle>
            <DialogDescription>
              Cadastre uma despesa avulsa, parcelada ou recorrente diretamente na
              sua fila.
            </DialogDescription>
          </DialogHeader>
          <ExpenseForm
            categories={expenseCategories}
            onSuccess={handleExpenseCreated}
            onCancel={() => setIsCreateExpenseOpen(false)}
            onCategoryCreated={() => void refetchCategories()}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={isCreateIncomeOpen} onOpenChange={setIsCreateIncomeOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Nova Receita</DialogTitle>
            <DialogDescription>
              Cadastre uma entrada avulsa, parcelada ou recorrente para compor
              seu saldo.
            </DialogDescription>
          </DialogHeader>
          <IncomeForm
            categories={incomeCategories}
            onSuccess={handleIncomeCreated}
            onCancel={() => setIsCreateIncomeOpen(false)}
            onCategoryCreated={() => void refetchCategories()}
          />
        </DialogContent>
      </Dialog>
    </section>
  );
}
