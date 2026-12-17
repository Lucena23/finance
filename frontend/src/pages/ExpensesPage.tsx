/**
 * ExpensesPage.tsx — Tela unificada de Lançamentos: Saídas e Entradas (v1.5.0).
 *
 * Unifica o cadastro e a gestão de Despesas (Saídas) e Receitas (Entradas)
 * em duas abas limpas, mantendo lazy fetch na aba de Entradas para evitar
 * chamadas desnecessárias na montagem inicial.
 *
 * REGRA (§8.1): proibido o uso de `any`. Tipos explícitos em todo o módulo.
 */

import {
  AlertCircle,
  CalendarClock,
  ChevronDown,
  Crown,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  Repeat,
  Search,
  X,
} from 'lucide-react';
import { useCallback, useContext, useMemo, useState } from 'react';

import { ExpenseCard } from '@/components/expense/ExpenseCard';
import { ExpenseForm } from '@/components/expense/ExpenseForm';
import { IncomeCard } from '@/components/income/IncomeCard';
import { IncomeForm } from '@/components/income/IncomeForm';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { AuthContext } from '@/contexts/AuthContext';
import { usePlan } from '@/contexts/PlanContext';
import { useCategories } from '@/hooks/useCategories';
import { useExpenses } from '@/hooks/useExpenses';
import { useIncomes } from '@/hooks/useIncomes';
import {
  ApiError,
  type Category,
  type Expense,
  type Income,
} from '@/lib/api';
import { cn } from '@/lib/cn';
import {
  CategoryType,
  ExpenseType,
  IncomeType,
  Role,
} from '@/lib/constants';

const EXPENSE_TYPE_GROUPS: readonly {
  type: ExpenseType;
  label: string;
  subtitle: string;
  icon: typeof Repeat;
  headerClass: string;
  badgeClass: string;
}[] = [
  {
    type: ExpenseType.RECURRENT,
    label: 'Recorrentes',
    subtitle: 'Contas fixas mensais',
    icon: Repeat,
    headerClass: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    badgeClass: 'bg-emerald-500/20 text-emerald-300',
  },
  {
    type: ExpenseType.INSTALLMENT,
    label: 'Parceladas',
    subtitle: 'Compras divididas em parcelas',
    icon: Layers,
    headerClass: 'border-purple-500/30 bg-purple-500/10 text-purple-300',
    badgeClass: 'bg-purple-500/20 text-purple-300',
  },
  {
    type: ExpenseType.SINGLE,
    label: 'Avulsas',
    subtitle: 'Gastos únicos do mês',
    icon: CalendarClock,
    headerClass: 'border-blue-500/30 bg-blue-500/10 text-blue-300',
    badgeClass: 'bg-blue-500/20 text-blue-300',
  },
] as const;

const INCOME_TYPE_GROUPS: readonly {
  type: IncomeType;
  label: string;
  subtitle: string;
  icon: typeof Repeat;
  headerClass: string;
  badgeClass: string;
}[] = [
  {
    type: IncomeType.RECURRENT,
    label: 'Recorrentes',
    subtitle: 'Salário e entradas fixas mensais',
    icon: Repeat,
    headerClass: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    badgeClass: 'bg-emerald-500/20 text-emerald-300',
  },
  {
    type: IncomeType.INSTALLMENT,
    label: 'Parceladas',
    subtitle: 'Recebimentos divididos em parcelas',
    icon: Layers,
    headerClass: 'border-purple-500/30 bg-purple-500/10 text-purple-300',
    badgeClass: 'bg-purple-500/20 text-purple-300',
  },
  {
    type: IncomeType.SINGLE,
    label: 'Avulsas',
    subtitle: 'Entradas pontuais e extras',
    icon: CalendarClock,
    headerClass: 'border-blue-500/30 bg-blue-500/10 text-blue-300',
    badgeClass: 'bg-blue-500/20 text-blue-300',
  },
] as const;

/**
 * Página de Lançamentos (rota "/expenses").
 */
export function ExpensesPage(): JSX.Element {
  const auth = useContext(AuthContext);
  const user = auth?.user ?? null;
  const { hasPremiumAccess, openPremiumModal } = usePlan();

  const [activeTab, setActiveTab] = useState<CategoryType>(
    CategoryType.EXPENSE,
  );

  const {
    expenses,
    isLoading: isLoadingExpenses,
    error: expensesError,
    refetch: refetchExpenses,
    remove: removeExpense,
    restore: restoreExpense,
    cancelRecurrence: cancelExpenseRecurrence,
    pendingIds: expensePendingIds,
  } = useExpenses();

  const {
    incomes,
    isLoading: isLoadingIncomes,
    error: incomesError,
    refetch: refetchIncomes,
    remove: removeIncome,
    cancelRecurrence: cancelIncomeRecurrence,
    pendingIds: incomePendingIds,
  } = useIncomes({ enabled: activeTab === CategoryType.INCOME });

  const { categories, refetch: refetchCategories } = useCategories();

  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [editingIncome, setEditingIncome] = useState<Income | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [collapsedGroups, setCollapsedGroups] = useState<
    Record<string, boolean>
  >({});

  const isExpenseTab = activeTab === CategoryType.EXPENSE;
  const isLoading = isExpenseTab ? isLoadingExpenses : isLoadingIncomes;
  const error = isExpenseTab ? expensesError : incomesError;

  const toggleGroup = useCallback((groupKey: string): void => {
    setCollapsedGroups((prev) => ({ ...prev, [groupKey]: !prev[groupKey] }));
  }, []);

  const filteredExpenses = useMemo<Expense[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return expenses;
    return expenses.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.description && item.description.toLowerCase().includes(q)),
    );
  }, [expenses, searchQuery]);

  const filteredIncomes = useMemo<Income[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return incomes;
    return incomes.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.description && item.description.toLowerCase().includes(q)),
    );
  }, [incomes, searchQuery]);

  const isReadOnlyMember = !hasPremiumAccess && user?.role === Role.MEMBER;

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

  const categoryById = useMemo<Map<string, Category>>(() => {
    const map = new Map<string, Category>();
    for (const category of categories) {
      map.set(category.id, category);
    }
    return map;
  }, [categories]);

  const handleTabChange = useCallback((tab: CategoryType): void => {
    setActiveTab(tab);
    setIsFormOpen(false);
    setEditingExpense(null);
    setEditingIncome(null);
    setActionError(null);
    setSearchQuery('');
  }, []);

  const handleOpenCreate = useCallback((): void => {
    if (isReadOnlyMember) {
      openPremiumModal('FAMILY_PLAN_EXPIRED');
      return;
    }
    setEditingExpense(null);
    setEditingIncome(null);
    setIsFormOpen(true);
    setActionError(null);
  }, [isReadOnlyMember, openPremiumModal]);

  const handleOpenEditExpense = useCallback(
    (expense: Expense): void => {
      if (isReadOnlyMember) {
        openPremiumModal('FAMILY_PLAN_EXPIRED');
        return;
      }
      setEditingIncome(null);
      setEditingExpense(expense);
      setIsFormOpen(true);
      setActionError(null);
      try {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch {
        /* ambiente de teste sem scrollTo */
      }
    },
    [isReadOnlyMember, openPremiumModal],
  );

  const handleOpenEditIncome = useCallback(
    (income: Income): void => {
      if (isReadOnlyMember) {
        openPremiumModal('FAMILY_PLAN_EXPIRED');
        return;
      }
      setEditingExpense(null);
      setEditingIncome(income);
      setIsFormOpen(true);
      setActionError(null);
      try {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch {
        /* ambiente de teste sem scrollTo */
      }
    },
    [isReadOnlyMember, openPremiumModal],
  );

  const handleCloseForm = useCallback((): void => {
    setIsFormOpen(false);
    setEditingExpense(null);
    setEditingIncome(null);
  }, []);

  const handleFormSuccess = useCallback((): void => {
    handleCloseForm();
    if (isExpenseTab) {
      void refetchExpenses();
    } else {
      void refetchIncomes();
    }
  }, [handleCloseForm, isExpenseTab, refetchExpenses, refetchIncomes]);

  const handleManualRefresh = useCallback(async (): Promise<void> => {
    setIsRefreshing(true);
    try {
      if (isExpenseTab) {
        await refetchExpenses();
      } else {
        await refetchIncomes();
      }
    } finally {
      setIsRefreshing(false);
    }
  }, [isExpenseTab, refetchExpenses, refetchIncomes]);

  const handleDeleteExpense = useCallback(
    async (expense: Expense): Promise<void> => {
      if (isReadOnlyMember) {
        openPremiumModal('FAMILY_PLAN_EXPIRED');
        return;
      }
      setActionError(null);
      try {
        await removeExpense(expense.id);
      } catch (err) {
        if (err instanceof ApiError && err.status === 402) {
          openPremiumModal(err.feature ?? 'FAMILY_PLAN_EXPIRED');
          return;
        }
        setActionError(
          err instanceof ApiError
            ? err.message
            : 'Não foi possível excluir a despesa.',
        );
      }
    },
    [isReadOnlyMember, openPremiumModal, removeExpense],
  );

  const handleRestoreExpense = useCallback(
    async (expense: Expense): Promise<void> => {
      if (isReadOnlyMember) {
        openPremiumModal('FAMILY_PLAN_EXPIRED');
        return;
      }
      setActionError(null);
      try {
        await restoreExpense(expense.id);
      } catch (err) {
        if (err instanceof ApiError && err.status === 402) {
          openPremiumModal(err.feature ?? 'FAMILY_PLAN_EXPIRED');
          return;
        }
        setActionError(
          err instanceof ApiError
            ? err.message
            : 'Não foi possível restaurar a despesa.',
        );
      }
    },
    [isReadOnlyMember, openPremiumModal, restoreExpense],
  );

  const handleCancelExpenseRecurrence = useCallback(
    async (expense: Expense): Promise<void> => {
      if (isReadOnlyMember) {
        openPremiumModal('FAMILY_PLAN_EXPIRED');
        return;
      }
      setActionError(null);
      try {
        await cancelExpenseRecurrence(expense.id);
      } catch (err) {
        if (err instanceof ApiError && err.status === 402) {
          openPremiumModal(err.feature ?? 'FAMILY_PLAN_EXPIRED');
          return;
        }
        setActionError(
          err instanceof ApiError
            ? err.message
            : 'Não foi possível encerrar a recorrência.',
        );
      }
    },
    [isReadOnlyMember, openPremiumModal, cancelExpenseRecurrence],
  );

  const handleDeleteIncome = useCallback(
    async (income: Income): Promise<void> => {
      if (isReadOnlyMember) {
        openPremiumModal('FAMILY_PLAN_EXPIRED');
        return;
      }
      setActionError(null);
      try {
        await removeIncome(income.id);
        window.dispatchEvent(new CustomEvent('balance-updated'));
      } catch (err) {
        if (err instanceof ApiError && err.status === 402) {
          openPremiumModal(err.feature ?? 'FAMILY_PLAN_EXPIRED');
          return;
        }
        setActionError(
          err instanceof ApiError
            ? err.message
            : 'Não foi possível excluir a receita.',
        );
      }
    },
    [isReadOnlyMember, openPremiumModal, removeIncome],
  );

  const handleCancelIncomeRecurrence = useCallback(
    async (income: Income): Promise<void> => {
      if (isReadOnlyMember) {
        openPremiumModal('FAMILY_PLAN_EXPIRED');
        return;
      }
      setActionError(null);
      try {
        await cancelIncomeRecurrence(income.id);
        window.dispatchEvent(new CustomEvent('balance-updated'));
      } catch (err) {
        if (err instanceof ApiError && err.status === 402) {
          openPremiumModal(err.feature ?? 'FAMILY_PLAN_EXPIRED');
          return;
        }
        setActionError(
          err instanceof ApiError
            ? err.message
            : 'Não foi possível encerrar a recorrência da receita.',
        );
      }
    },
    [isReadOnlyMember, openPremiumModal, cancelIncomeRecurrence],
  );

  const activeItemsCount = isExpenseTab ? expenses.length : incomes.length;

  return (
    <section className="flex flex-col gap-4">
      <header className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold tracking-tight">Lançamentos</h1>
          <p className="text-muted-foreground text-sm">
            {isExpenseTab
              ? 'Gerencie despesas avulsas, parceladas e recorrentes.'
              : 'Gerencie salários, entradas extras, parceladas e recorrentes.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Atualizar lançamentos"
            disabled={isRefreshing}
            onClick={() => void handleManualRefresh()}
            data-testid="expenses-refresh-button"
          >
            {isRefreshing ? (
              <Spinner label="Atualizando lançamentos…" />
            ) : (
              <RefreshCw aria-hidden="true" className="h-4 w-4" />
            )}
          </Button>

          {!isFormOpen ? (
            <Button
              type="button"
              size="sm"
              onClick={handleOpenCreate}
              data-testid="expenses-new-button"
              className={cn(
                isReadOnlyMember &&
                  'border border-amber-400 bg-gradient-to-r from-amber-500 to-yellow-500 font-bold text-slate-950 hover:brightness-105',
              )}
            >
              {isReadOnlyMember ? (
                <Lock aria-hidden="true" className="h-3.5 w-3.5" />
              ) : (
                <Plus aria-hidden="true" className="h-4 w-4" />
              )}
              <span>{isExpenseTab ? 'Nova saída' : 'Nova entrada'}</span>
              {isReadOnlyMember && (
                <Crown aria-hidden="true" className="h-3.5 w-3.5" />
              )}
            </Button>
          ) : null}
        </div>
      </header>

      {/* Abas Saídas / Entradas */}
      <div
        role="tablist"
        aria-label="Tipo de lançamento"
        className="bg-muted/60 border-border inline-flex w-full rounded-lg border p-1 sm:w-auto sm:self-start"
      >
        <button
          type="button"
          role="tab"
          aria-selected={isExpenseTab}
          data-testid="transactions-tab-expense"
          onClick={() => handleTabChange(CategoryType.EXPENSE)}
          className={cn(
            'flex-1 rounded-md px-4 py-1.5 text-sm font-medium transition-colors sm:flex-none',
            isExpenseTab
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          Saídas
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={!isExpenseTab}
          data-testid="transactions-tab-income"
          onClick={() => handleTabChange(CategoryType.INCOME)}
          className={cn(
            'flex-1 rounded-md px-4 py-1.5 text-sm font-medium transition-colors sm:flex-none',
            !isExpenseTab
              ? 'bg-background text-emerald-400 shadow-sm'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          Entradas
        </button>
      </div>

      {/* Formulário de criação/edição */}
      {isFormOpen ? (
        <Card data-testid="expenses-form-container">
          <CardContent className="flex flex-col gap-4 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">
                {isExpenseTab
                  ? editingExpense
                    ? 'Editar despesa'
                    : 'Nova despesa'
                  : editingIncome
                    ? 'Editar receita'
                    : 'Nova receita'}
              </h2>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Fechar formulário"
                onClick={handleCloseForm}
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </Button>
            </div>

            {isExpenseTab ? (
              <ExpenseForm
                categories={expenseCategories}
                expense={editingExpense}
                onSuccess={handleFormSuccess}
                onCancel={handleCloseForm}
                onCategoryCreated={() => void refetchCategories()}
              />
            ) : (
              <IncomeForm
                categories={incomeCategories}
                income={editingIncome}
                onSuccess={handleFormSuccess}
                onCancel={handleCloseForm}
                onCategoryCreated={() => void refetchCategories()}
              />
            )}
          </CardContent>
        </Card>
      ) : null}

      {actionError ? (
        <p
          role="alert"
          className="text-destructive text-sm font-medium"
          data-testid="expenses-action-error"
        >
          {actionError}
        </p>
      ) : null}

      {/* Estado de carregamento */}
      {isLoading ? (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col gap-3"
          data-testid="expenses-loading"
        >
          <span className="sr-only">Carregando lançamentos…</span>
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="bg-muted h-20 w-full animate-pulse rounded-lg"
            />
          ))}
        </div>
      ) : null}

      {/* Estado de erro */}
      {!isLoading && error ? (
        <Card
          role="alert"
          className="border-destructive/40"
          data-testid="expenses-error"
        >
          <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
            <AlertCircle
              aria-hidden="true"
              className="text-destructive h-8 w-8"
            />
            <p className="text-sm font-medium">{error}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                void (isExpenseTab ? refetchExpenses() : refetchIncomes())
              }
            >
              <RefreshCw aria-hidden="true" className="h-4 w-4" />
              Tentar novamente
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {/* Estado vazio */}
      {!isLoading && !error && activeItemsCount === 0 ? (
        <Card data-testid="expenses-empty">
          <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
            <p className="text-base font-semibold">
              {isExpenseTab
                ? 'Nenhuma despesa cadastrada'
                : 'Nenhuma receita cadastrada'}
            </p>
            <p className="text-muted-foreground text-sm">
              {isExpenseTab
                ? 'Comece criando sua primeira despesa avulsa, parcelada ou recorrente.'
                : 'Cadastre seu salário, freelas ou entradas extras para acompanhar seu saldo real.'}
            </p>
            <Button type="button" size="sm" onClick={handleOpenCreate}>
              <Plus aria-hidden="true" className="h-4 w-4" />
              {isExpenseTab ? 'Nova despesa' : 'Nova receita'}
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {/* Listagem agrupada por tipo */}
      {!isLoading && !error && activeItemsCount > 0 ? (
        <div
          className="flex flex-col gap-4"
          data-testid={isExpenseTab ? 'expenses-list' : 'incomes-list'}
        >
          <div className="relative">
            <Search
              aria-hidden="true"
              className="text-muted-foreground pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
            />
            <Input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={
                isExpenseTab
                  ? 'Buscar despesa por nome…'
                  : 'Buscar receita por nome…'
              }
              className="pl-9"
              data-testid="expenses-search-input"
            />
          </div>

          {isExpenseTab ? (
            filteredExpenses.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center text-sm text-muted-foreground">
                  Nenhuma despesa encontrada para &ldquo;{searchQuery}&rdquo;.
                </CardContent>
              </Card>
            ) : (
              EXPENSE_TYPE_GROUPS.map((group) => {
                const groupItems = filteredExpenses.filter((exp) => {
                  const normalized =
                    exp.type === ExpenseType.RECURRENT ||
                    exp.type === ExpenseType.INSTALLMENT
                      ? exp.type
                      : ExpenseType.SINGLE;
                  return normalized === group.type;
                });

                if (groupItems.length === 0) return null;

                const groupKey = `EXP_${group.type}`;
                const isCollapsed = Boolean(collapsedGroups[groupKey]);
                const GroupIcon = group.icon;

                return (
                  <section
                    key={group.type}
                    aria-label={`${group.label} (${groupItems.length})`}
                    data-testid={`expenses-group-${group.type}`}
                    className="flex flex-col gap-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => toggleGroup(groupKey)}
                      aria-expanded={!isCollapsed}
                      className={cn(
                        'flex w-full items-center justify-between rounded-md border px-3 py-2 text-left transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        group.headerClass,
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <GroupIcon
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0"
                        />
                        <span className="text-sm font-semibold">
                          {group.label}
                        </span>
                        <span className="hidden text-xs opacity-75 sm:inline">
                          — {group.subtitle}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-xs font-semibold',
                            group.badgeClass,
                          )}
                        >
                          {groupItems.length}
                        </span>
                        <ChevronDown
                          aria-hidden="true"
                          className={cn(
                            'h-4 w-4 transition-transform duration-200',
                            isCollapsed && '-rotate-90',
                          )}
                        />
                      </div>
                    </button>

                    {!isCollapsed ? (
                      <ul className="flex flex-col gap-2.5">
                        {groupItems.map((expense) => (
                          <li key={expense.id}>
                            <ExpenseCard
                              expense={expense}
                              category={categoryById.get(expense.categoryId)}
                              isDeleted={expense.deletedAt !== null}
                              isBusy={expensePendingIds.has(expense.id)}
                              onEdit={handleOpenEditExpense}
                              onDelete={(item) => void handleDeleteExpense(item)}
                              onRestore={(item) =>
                                void handleRestoreExpense(item)
                              }
                              onCancelRecurrence={(item) =>
                                void handleCancelExpenseRecurrence(item)
                              }
                            />
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </section>
                );
              })
            )
          ) : filteredIncomes.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center text-sm text-muted-foreground">
                Nenhuma receita encontrada para &ldquo;{searchQuery}&rdquo;.
              </CardContent>
            </Card>
          ) : (
            INCOME_TYPE_GROUPS.map((group) => {
              const groupItems = filteredIncomes.filter((inc) => {
                const normalized =
                  inc.type === IncomeType.RECURRENT ||
                  inc.type === IncomeType.INSTALLMENT
                    ? inc.type
                    : IncomeType.SINGLE;
                return normalized === group.type;
              });

              if (groupItems.length === 0) return null;

              const groupKey = `INC_${group.type}`;
              const isCollapsed = Boolean(collapsedGroups[groupKey]);
              const GroupIcon = group.icon;

              return (
                <section
                  key={group.type}
                  aria-label={`${group.label} (${groupItems.length})`}
                  data-testid={`incomes-group-${group.type}`}
                  className="flex flex-col gap-2.5"
                >
                  <button
                    type="button"
                    onClick={() => toggleGroup(groupKey)}
                    aria-expanded={!isCollapsed}
                    className={cn(
                      'flex w-full items-center justify-between rounded-md border px-3 py-2 text-left transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      group.headerClass,
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <GroupIcon
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0"
                      />
                      <span className="text-sm font-semibold">
                        {group.label}
                      </span>
                      <span className="hidden text-xs opacity-75 sm:inline">
                        — {group.subtitle}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-xs font-semibold',
                          group.badgeClass,
                        )}
                      >
                        {groupItems.length}
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        className={cn(
                          'h-4 w-4 transition-transform duration-200',
                          isCollapsed && '-rotate-90',
                        )}
                      />
                    </div>
                  </button>

                  {!isCollapsed ? (
                    <ul className="flex flex-col gap-2.5">
                      {groupItems.map((income) => (
                        <li key={income.id}>
                          <IncomeCard
                            income={income}
                            category={categoryById.get(income.categoryId)}
                            isBusy={incomePendingIds.has(income.id)}
                            onEdit={handleOpenEditIncome}
                            onDelete={(item) => void handleDeleteIncome(item)}
                            onCancelRecurrence={(item) =>
                              void handleCancelIncomeRecurrence(item)
                            }
                          />
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </section>
              );
            })
          )}
        </div>
      ) : null}
    </section>
  );
}
