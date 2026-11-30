/**
 * ExpenseForm.tsx — Formulário de criação/edição de despesas (TAREFA 42).
 *
 * Suporta os três tipos fundamentais de despesa (RN-05 / §8.4):
 *  - SINGLE:      despesa avulsa — exige dueDate (vencimento único).
 *  - INSTALLMENT: despesa parcelada — exige dueDate (1º vencimento) e
 *                 totalInstallments (N >= 2).
 *  - RECURRENT:   despesa recorrente — exige dueDate (1º vencimento);
 *                 projeção mensal contínua (sem quantidade final).
 *
 * Campos condicionais são exibidos conforme o tipo selecionado. O valor
 * monetário é digitado em reais e convertido para centavos (Int) via
 * parseCurrencyToCents antes do envio à API (§8.2 — regra inegociável).
 *
 * ─────────────────────────────────────────────────────────────────────────
 * BUGFIX TAREFA 12 — Edição de despesas RECURRENT / INSTALLMENT
 * ─────────────────────────────────────────────────────────────────────────
 * O formulário de edição quebrava a interface (crash silencioso no React) ao
 * abrir despesas dos tipos RECURRENT ou INSTALLMENT, e ainda impedia a
 * abertura de qualquer edição subsequente. Causas-raiz corrigidas:
 *
 *  1. `(expense.totalAmount / 100).toFixed(2)` lançava TypeError quando o
 *     payload vinha parcial (totalAmount ausente/undefined/null/NaN). Agora a
 *     conversão passa por `centsToInputValue`, que é defensiva.
 *  2. `setType(expense.type)` aceitava qualquer valor. Um `type` inválido
 *     quebrava a renderização condicional e os lookups de rótulo. Agora o
 *     tipo é validado por `normalizeExpenseType` (fallback SINGLE).
 *  3. O `useEffect` de sincronização não resetava `error`/`isSubmitting` ao
 *     trocar a despesa em edição, deixando estado sujo que bloqueava a
 *     próxima edição. Agora o efeito reseta o estado de submissão.
 *  4. A chave de sincronização passou a considerar `expense.id` (e não apenas
 *     a referência do objeto), garantindo que trocar de despesa re-hidrate o
 *     formulário mesmo quando o objeto é reutilizado/mutado.
 *
 * REGRA (§8.1): proibido o uso de `any`. Tipos explícitos em todo o módulo.
 */

import { Loader2, Plus, Save } from 'lucide-react';
import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';

import { CategoryForm } from '@/components/category/CategoryForm';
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
  categoriesApi,
  expensesApi,
  type Category,
  type Expense,
  type ExpenseWithItems,
} from '@/lib/api';
import { cn } from '@/lib/cn';
import { CategoryType, ExpenseType } from '@/lib/constants';
import { parseCurrencyToCents } from '@/lib/utils';

/**
 * Payload normalizado emitido pelo formulário ao confirmar.
 * Os valores monetários já estão convertidos para centavos (Int).
 */
export interface ExpenseFormValues {
  title: string;
  description?: string;
  type: ExpenseType;
  totalAmount: number;
  categoryId: string;
  dueDate: string;
  totalInstallments?: number;
}

interface ExpenseFormProps {
  /** Categorias disponíveis para seleção (escopo do workspace). */
  categories: Category[];
  /** Despesa existente para edição. Quando ausente, o formulário cria. */
  expense?: Expense | null;
  /** Callback disparado após criação/edição bem-sucedida. */
  onSuccess?: (expense: ExpenseWithItems | Expense) => void;
  /** Callback disparado ao cancelar o formulário. */
  onCancel?: () => void;
  /** Callback opcional disparado quando uma nova categoria é criada inline. */
  onCategoryCreated?: (category: Category) => void;
}

/**
 * Rótulos amigáveis de cada tipo de despesa.
 */
const TYPE_OPTIONS: readonly { value: ExpenseType; label: string; hint: string }[] =
  [
    {
      value: ExpenseType.SINGLE,
      label: 'Avulsa',
      hint: 'Cobrança única com vencimento informado.',
    },
    {
      value: ExpenseType.INSTALLMENT,
      label: 'Parcelada',
      hint: 'Dividida em N parcelas mensais.',
    },
    {
      value: ExpenseType.RECURRENT,
      label: 'Recorrente',
      hint: 'Projeção mensal contínua, sem fim definido.',
    },
  ] as const;

/**
 * Conjunto imutável dos tipos válidos de despesa, usado para validar o
 * `type` recebido do payload antes de alimentar o estado do formulário.
 */
const VALID_EXPENSE_TYPES: ReadonlySet<string> = new Set<string>([
  ExpenseType.SINGLE,
  ExpenseType.INSTALLMENT,
  ExpenseType.RECURRENT,
]);

/**
 * Normaliza o tipo de despesa recebido do payload.
 *
 * Defensivo contra payloads parciais/legados: qualquer valor que não seja um
 * ExpenseType conhecido cai no fallback SINGLE, evitando que a renderização
 * condicional e os lookups de rótulo quebrem a interface (TAREFA 12).
 *
 * @param value Valor bruto recebido (pode ser undefined/null/string inválida).
 * @returns Um ExpenseType válido.
 */
function normalizeExpenseType(value: unknown): ExpenseType {
  if (typeof value === 'string' && VALID_EXPENSE_TYPES.has(value)) {
    return value as ExpenseType;
  }

  return ExpenseType.SINGLE;
}

/**
 * Converte um valor monetário em centavos (Int) para a string de entrada do
 * formulário no padrão brasileiro "1234,56".
 *
 * Defensivo (TAREFA 12): retorna string vazia quando o valor é ausente,
 * nulo, não numérico ou não finito — evitando o TypeError que quebrava a
 * edição de despesas com payload parcial.
 *
 * @param cents Valor em centavos (pode ser undefined/null/NaN).
 * @returns String formatada para o input, ou '' quando inválido.
 */
function centsToInputValue(cents: unknown): string {
  if (typeof cents !== 'number' || !Number.isFinite(cents)) {
    return '';
  }

  return (Math.trunc(cents) / 100).toFixed(2).replace('.', ',');
}

/**
 * Retorna a data de hoje no formato "YYYY-MM-DD" no fuso America/Sao_Paulo,
 * adequado ao atributo `date` de um <input type="date">.
 */
function todayIsoDate(): string {
  // formatToParts evita depender do separador/ordem do locale (difere entre motores, ex.: WebKit/iOS).
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const year = parts.find((part) => part.type === 'year')?.value ?? '';
  const month = parts.find((part) => part.type === 'month')?.value ?? '';
  const day = parts.find((part) => part.type === 'day')?.value ?? '';

  return `${year}-${month}-${day}`;
}

/**
 * Converte uma data "YYYY-MM-DD" (input date) em timestamp ISO 8601 ancorado
 * ao meio-dia UTC, evitando deslocamento de dia por fuso horário.
 */
function isoDateToTimestamp(value: string): string {
  const [year, month, day] = value.split('-').map((part) => Number(part));

  if (!year || !month || !day) {
    return new Date().toISOString();
  }

  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0)).toISOString();
}

/**
 * Formulário de criação/edição de despesas dos três tipos.
 */
export function ExpenseForm({
  categories,
  expense,
  onSuccess,
  onCancel,
  onCategoryCreated,
}: ExpenseFormProps): JSX.Element {
  const { hasPremiumAccess, openPremiumModal } = usePlan();
  const titleFieldId = useId();
  const descriptionFieldId = useId();
  const amountFieldId = useId();
  const categoryFieldId = useId();
  const dueDateFieldId = useId();
  const installmentsFieldId = useId();

  const isEditing = Boolean(expense);

  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [type, setType] = useState<ExpenseType>(ExpenseType.SINGLE);
  const [amountInput, setAmountInput] = useState<string>('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [dueDate, setDueDate] = useState<string>(todayIsoDate());
  const [installmentsInput, setInstallmentsInput] = useState<string>('2');
  const [amountInputMode, setAmountInputMode] = useState<'total' | 'parcel'>('total');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [extraCategories, setExtraCategories] = useState<Category[]>([]);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState<boolean>(false);

  const availableCategories = useMemo<Category[]>(() => {
    const seen = new Set<string>();
    const list: Category[] = [];
    for (const cat of [...categories, ...extraCategories]) {
      const catType = cat.type ?? CategoryType.EXPENSE;
      if (catType === CategoryType.EXPENSE && !seen.has(cat.id)) {
        seen.add(cat.id);
        list.push(cat);
      }
    }
    return list;
  }, [categories, extraCategories]);

  // Identificador estável da despesa em edição. Usado como dependência do
  // efeito de sincronização para garantir re-hidratação ao trocar de despesa
  // mesmo quando a referência do objeto é reutilizada (TAREFA 12).
  const editingExpenseId = expense?.id ?? null;

  // Sincroniza o formulário com a despesa em edição.
  useEffect(() => {
    // Reseta o estado de submissão a cada troca de despesa, evitando que um
    // erro/submissão anterior bloqueie a próxima edição (TAREFA 12).
    setError(null);
    setIsSubmitting(false);
    setAmountInputMode('total');

    if (expense) {
      setTitle(typeof expense.title === 'string' ? expense.title : '');
      setDescription(
        typeof expense.description === 'string' ? expense.description : '',
      );
      setType(normalizeExpenseType(expense.type));
      setAmountInput(centsToInputValue(expense.totalAmount));
      setCategoryId(
        typeof expense.categoryId === 'string' ? expense.categoryId : '',
      );
      setDueDate(todayIsoDate());
      return;
    }

    // Modo criação: restaura os valores padrão.
    setTitle('');
    setDescription('');
    setType(ExpenseType.SINGLE);
    setAmountInput('');
    setDueDate(todayIsoDate());
    setInstallmentsInput('2');
  }, [editingExpenseId, expense]);

  // Pré-seleciona a primeira categoria disponível ao criar.
  useEffect(() => {
    if (!expense && categoryId === '' && availableCategories.length > 0) {
      setCategoryId(availableCategories[0].id);
    }
  }, [expense, categoryId, availableCategories]);

  const handleOpenNewCategoryModal = (): void => {
    if (!hasPremiumAccess && availableCategories.length >= 5) {
      openPremiumModal('CATEGORY_LIMIT');
      return;
    }
    setIsCategoryModalOpen(true);
  };

  const handleCreateCategory = async (values: {
    name: string;
    color: string;
    icon: string;
  }): Promise<void> => {
    try {
      const created = await categoriesApi.create({
        ...values,
        type: CategoryType.EXPENSE,
      });
      setExtraCategories((prev) => [...prev, created]);
      setCategoryId(created.id);
      onCategoryCreated?.(created);
      setIsCategoryModalOpen(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) {
        setIsCategoryModalOpen(false);
        openPremiumModal(err.feature ?? 'CATEGORY_LIMIT');
        return;
      }
      throw err;
    }
  };

  const totalInstallments = useMemo<number>(() => {
    const parsed = Number.parseInt(installmentsInput, 10);
    return Number.isFinite(parsed) ? parsed : 0;
  }, [installmentsInput]);

  const parsedAmountCents = useMemo<number>(
    () => parseCurrencyToCents(amountInput),
    [amountInput],
  );
  
  const totalAmountCents = useMemo<number>(() => {
    if (type === ExpenseType.INSTALLMENT && !isEditing && amountInputMode === 'parcel' && totalInstallments > 0) {
       return parsedAmountCents * totalInstallments;
    }
    return parsedAmountCents;
  }, [parsedAmountCents, type, isEditing, amountInputMode, totalInstallments]);

  const isInstallment = type === ExpenseType.INSTALLMENT;
  const isRecurrent = type === ExpenseType.RECURRENT;

  const isTitleValid = title.trim().length > 0;
  const isAmountValid = totalAmountCents > 0;
  const isCategoryValid = categoryId.length > 0;
  const isDueDateValid = dueDate.length > 0;
  const isInstallmentsValid = !isInstallment || totalInstallments >= 2;

  const isFormValid =
    isTitleValid &&
    isAmountValid &&
    isCategoryValid &&
    isDueDateValid &&
    isInstallmentsValid;

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault();

    if (!isFormValid) {
      setError('Preencha todos os campos obrigatórios corretamente.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      if (isEditing && expense) {
        const updated = await expensesApi.update(expense.id, {
          title: title.trim(),
          description:
            description.trim().length > 0 ? description.trim() : undefined,
          categoryId,
          totalAmount: totalAmountCents,
        });
        onSuccess?.(updated);
      } else {
        const created = await expensesApi.create({
          title: title.trim(),
          description:
            description.trim().length > 0 ? description.trim() : undefined,
          type,
          totalAmount: totalAmountCents,
          categoryId,
          dueDate: isoDateToTimestamp(dueDate),
          totalInstallments: isInstallment ? totalInstallments : undefined,
        });
        onSuccess?.(created);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) {
        onCancel?.();
        openPremiumModal(err.feature ?? 'FAMILY_PLAN_EXPIRED');
        return;
      }
      const message =
        err instanceof ApiError
          ? err.message
          : 'Não foi possível salvar a despesa. Tente novamente.';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-4"
        data-testid="expense-form"
      >
      {/* Título */}
      <div className="flex flex-col gap-2">
        <Label htmlFor={titleFieldId}>Título *</Label>
        <Input
          id={titleFieldId}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Ex: Conta de energia"
          autoComplete="off"
          aria-invalid={!isTitleValid && title.length > 0}
          data-testid="expense-form-title"
        />
      </div>

      {/* Descrição */}
      <div className="flex flex-col gap-2">
        <Label htmlFor={descriptionFieldId}>Descrição (opcional)</Label>
        <textarea
          id={descriptionFieldId}
          rows={2}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Detalhes adicionais da despesa…"
          data-testid="expense-form-description"
          className={cn(
            'border-input bg-background placeholder:text-muted-foreground focus-visible:ring-ring flex w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
          )}
        />
      </div>

      {/* Tipo de despesa (somente na criação) */}
      {!isEditing ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium leading-none">Tipo *</legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {TYPE_OPTIONS.map((option) => {
              const isSelected = type === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setType(option.value)}
                  aria-pressed={isSelected}
                  data-testid={`expense-form-type-${option.value}`}
                  className={cn(
                    'group flex flex-col gap-1 rounded-md border p-3 text-left transition-colors',
                    'focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-2',
                    isSelected
                      ? 'border-primary bg-primary/5 text-primary'
                      : 'border-input hover:bg-accent hover:text-accent-foreground',
                  )}
                >
                  <span className={cn("text-sm font-semibold transition-colors", !isSelected && "group-hover:text-accent-foreground")}>{option.label}</span>
                  <span className={cn("text-muted-foreground text-xs transition-colors", !isSelected && "group-hover:text-accent-foreground/80")}>
                    {option.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      {/* Valor total */}
      <div className="flex flex-col gap-2">
        {!isEditing && isInstallment ? (
          <fieldset className="flex flex-col gap-2 mb-2 p-3 bg-muted/30 border border-border rounded-md">
            <legend className="text-sm font-semibold leading-none mb-2">O valor que você vai digitar é referente a:</legend>
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="radio" className="accent-primary w-4 h-4" checked={amountInputMode === 'total'} onChange={() => setAmountInputMode('total')} />
                Valor TOTAL da compra
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="radio" className="accent-primary w-4 h-4" checked={amountInputMode === 'parcel'} onChange={() => setAmountInputMode('parcel')} />
                Valor da PARCELA
              </label>
            </div>
          </fieldset>
        ) : null}

        <Label htmlFor={amountFieldId}>
          {isInstallment && !isEditing 
             ? (amountInputMode === 'total' ? 'Digite o Valor Total (R$) *' : 'Digite o Valor de 1 Parcela (R$) *')
             : 'Valor (R$) *'}
        </Label>
        <Input
          id={amountFieldId}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          value={amountInput}
          onChange={(event) => setAmountInput(event.target.value)}
          aria-invalid={!isAmountValid && amountInput.length > 0}
          data-testid="expense-form-amount"
        />
        {isInstallment && isAmountValid && totalInstallments >= 2 ? (
          <div className="bg-primary/10 border border-primary/20 p-3 rounded-md mt-1">
            <p className="text-foreground font-semibold text-sm">
              Custo Total desta Despesa: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalAmountCents / 100)}
            </p>
            <p className="text-muted-foreground text-xs mt-1">
              O sistema vai gerar {totalInstallments} parcelas de {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              }).format(Math.floor(totalAmountCents / totalInstallments) / 100)} cada.
            </p>
          </div>
        ) : null}
      </div>

      {/* Categoria */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={categoryFieldId}>Categoria *</Label>
          <button
            type="button"
            onClick={handleOpenNewCategoryModal}
            data-testid="expense-form-new-category-btn"
            className="inline-flex items-center gap-1 rounded-sm text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
            Nova categoria
          </button>
        </div>
        <select
          id={categoryFieldId}
          value={categoryId}
          onChange={(event) => {
            if (event.target.value === '__NEW_CATEGORY__') {
              handleOpenNewCategoryModal();
              return;
            }
            setCategoryId(event.target.value);
          }}
          aria-invalid={!isCategoryValid}
          data-testid="expense-form-category"
          className={cn(
            'border-input bg-background focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
          )}
        >
          <option value="" disabled>
            Selecione uma categoria
          </option>
          {availableCategories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
          <option value="__NEW_CATEGORY__" className="font-semibold text-primary">
            + Criar nova categoria…
          </option>
        </select>
      </div>

      {/* Vencimento (SINGLE / INSTALLMENT / RECURRENT) */}
      {!isEditing ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor={dueDateFieldId}>
            {isRecurrent
              ? 'Primeiro vencimento *'
              : isInstallment
                ? 'Vencimento da 1ª parcela *'
                : 'Vencimento *'}
          </Label>
          <Input
            id={dueDateFieldId}
            type="date"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
            aria-invalid={!isDueDateValid}
            data-testid="expense-form-due-date"
          />
        </div>
      ) : null}

      {/* Número de parcelas (INSTALLMENT) */}
      {!isEditing && isInstallment ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor={installmentsFieldId}>Número de parcelas *</Label>
          <Input
            id={installmentsFieldId}
            type="number"
            min={2}
            step={1}
            inputMode="numeric"
            value={installmentsInput}
            onChange={(event) => setInstallmentsInput(event.target.value)}
            aria-invalid={!isInstallmentsValid}
            data-testid="expense-form-installments"
          />
          {!isInstallmentsValid ? (
            <p className="text-destructive text-xs">
              Informe no mínimo 2 parcelas.
            </p>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="text-destructive text-sm font-medium"
          data-testid="expense-form-error"
        >
          {error}
        </p>
      ) : null}

      <div className="flex flex-col gap-2 pt-2 sm:flex-row-reverse">
        <Button
          type="submit"
          disabled={isSubmitting || !isFormValid}
          className="w-full sm:w-auto"
          data-testid="expense-form-submit"
        >
          {isSubmitting ? (
            <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
          ) : (
            <Save aria-hidden="true" className="h-4 w-4" />
          )}
          {isEditing ? 'Salvar alterações' : 'Criar despesa'}
        </Button>
        {onCancel ? (
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={onCancel}
            className="w-full sm:w-auto"
          >
            Cancelar
          </Button>
        ) : null}
      </div>
    </form>

    <Dialog open={isCategoryModalOpen} onOpenChange={setIsCategoryModalOpen}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Nova Categoria</DialogTitle>
          <DialogDescription>
            Crie uma categoria sem sair do cadastro da sua despesa.
          </DialogDescription>
        </DialogHeader>
        <CategoryForm
          onSubmit={handleCreateCategory}
          onCancel={() => setIsCategoryModalOpen(false)}
        />
      </DialogContent>
    </Dialog>
  </>
  );
}
