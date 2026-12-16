/**
 * IncomeForm.tsx — Formulário de criação/edição de receitas (v1.5.0).
 *
 * Suporta receitas Avulsas (SINGLE), Parceladas (INSTALLMENT) e Recorrentes (RECURRENT),
 * criação inline de categoria de Entrada e opção "Já foi recebida?" para SINGLE.
 */

import { Loader2, Lock, Plus, Save } from 'lucide-react';
import { type FormEvent, useEffect, useId, useMemo, useState } from 'react';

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
  incomesApi,
  type Category,
  type Income,
  type IncomeWithItems,
} from '@/lib/api';
import { cn } from '@/lib/cn';
import { CategoryType, IncomeType } from '@/lib/constants';
import { formatCurrency, parseCurrencyToCents } from '@/lib/utils';

export interface IncomeFormProps {
  categories: Category[];
  income?: Income | null;
  onSuccess?: (income: IncomeWithItems | Income) => void;
  onCancel?: () => void;
  onCategoryCreated?: (category: Category) => void;
}

const TYPE_OPTIONS: readonly {
  value: IncomeType;
  label: string;
  hint: string;
}[] = [
  {
    value: IncomeType.SINGLE,
    label: 'Avulsa',
    hint: 'Entrada única com data prevista.',
  },
  {
    value: IncomeType.INSTALLMENT,
    label: 'Parcelada',
    hint: 'Recebimento dividido em N parcelas mensais.',
  },
  {
    value: IncomeType.RECURRENT,
    label: 'Recorrente',
    hint: 'Salário, pensão ou renda fixa mensal.',
  },
] as const;

const VALID_INCOME_TYPES: ReadonlySet<string> = new Set<string>([
  IncomeType.SINGLE,
  IncomeType.INSTALLMENT,
  IncomeType.RECURRENT,
]);

function normalizeIncomeType(value: unknown): IncomeType {
  if (typeof value === 'string' && VALID_INCOME_TYPES.has(value)) {
    return value as IncomeType;
  }
  return IncomeType.SINGLE;
}

function centsToInputValue(cents: unknown): string {
  if (typeof cents !== 'number' || !Number.isFinite(cents)) {
    return '';
  }
  return (Math.trunc(cents) / 100).toFixed(2).replace('.', ',');
}

function todayIsoDate(): string {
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

function isoDateToTimestamp(value: string): string {
  const [year, month, day] = value.split('-').map((part) => Number(part));
  if (!year || !month || !day) {
    return new Date().toISOString();
  }
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0)).toISOString();
}

export function IncomeForm({
  categories,
  income,
  onSuccess,
  onCancel,
  onCategoryCreated,
}: IncomeFormProps): JSX.Element {
  const { hasPremiumAccess, openPremiumModal } = usePlan();
  const titleFieldId = useId();
  const descriptionFieldId = useId();
  const amountFieldId = useId();
  const categoryFieldId = useId();
  const dueDateFieldId = useId();
  const installmentsFieldId = useId();
  const markReceivedFieldId = useId();

  const isEditing = Boolean(income);

  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [type, setType] = useState<IncomeType>(IncomeType.SINGLE);
  const [amountInput, setAmountInput] = useState<string>('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [dueDate, setDueDate] = useState<string>(todayIsoDate());
  const [installmentsInput, setInstallmentsInput] = useState<string>('2');
  const [amountInputMode, setAmountInputMode] = useState<'total' | 'parcel'>(
    'total',
  );
  const [markAsReceived, setMarkAsReceived] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [extraCategories, setExtraCategories] = useState<Category[]>([]);
  const [isCategoryModalOpen, setIsCategoryModalOpen] =
    useState<boolean>(false);

  const availableCategories = useMemo<Category[]>(() => {
    const seen = new Set<string>();
    const list: Category[] = [];
    for (const cat of [...categories, ...extraCategories]) {
      const catType = cat.type ?? CategoryType.EXPENSE;
      if (catType === CategoryType.INCOME && !seen.has(cat.id)) {
        seen.add(cat.id);
        list.push(cat);
      }
    }
    return list;
  }, [categories, extraCategories]);

  const editingIncomeId = income?.id ?? null;

  useEffect(() => {
    setError(null);
    setIsSubmitting(false);
    setAmountInputMode('total');

    if (income) {
      setTitle(typeof income.title === 'string' ? income.title : '');
      setDescription(
        typeof income.description === 'string' ? income.description : '',
      );
      setType(normalizeIncomeType(income.type));
      setAmountInput(centsToInputValue(income.totalAmount));
      setCategoryId(
        typeof income.categoryId === 'string' ? income.categoryId : '',
      );
      setDueDate(todayIsoDate());
      setMarkAsReceived(false);
      return;
    }

    setTitle('');
    setDescription('');
    setType(IncomeType.SINGLE);
    setAmountInput('');
    setDueDate(todayIsoDate());
    setInstallmentsInput('2');
    setMarkAsReceived(false);
  }, [editingIncomeId, income]);

  useEffect(() => {
    if (!income && categoryId === '' && availableCategories.length > 0) {
      setCategoryId(availableCategories[0].id);
    }
  }, [income, categoryId, availableCategories]);

  const handleOpenNewCategoryModal = (): void => {
    if (!hasPremiumAccess && availableCategories.length >= 3) {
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
        type: CategoryType.INCOME,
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
    if (
      type === IncomeType.INSTALLMENT &&
      !isEditing &&
      amountInputMode === 'parcel' &&
      totalInstallments > 0
    ) {
      return parsedAmountCents * totalInstallments;
    }
    return parsedAmountCents;
  }, [parsedAmountCents, type, isEditing, amountInputMode, totalInstallments]);

  const isSingle = type === IncomeType.SINGLE;
  const isInstallment = type === IncomeType.INSTALLMENT;
  const isRecurrent = type === IncomeType.RECURRENT;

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
      if (isEditing && income) {
        const updated = await incomesApi.update(income.id, {
          title: title.trim(),
          description:
            description.trim().length > 0 ? description.trim() : undefined,
          categoryId,
          totalAmount: totalAmountCents,
        });
        window.dispatchEvent(new CustomEvent('balance-updated'));
        onSuccess?.(updated);
      } else {
        const created = await incomesApi.create({
          title: title.trim(),
          description:
            description.trim().length > 0 ? description.trim() : undefined,
          type,
          totalAmount: totalAmountCents,
          categoryId,
          dueDate: isoDateToTimestamp(dueDate),
          totalInstallments: isInstallment ? totalInstallments : undefined,
          markAsReceived: isSingle ? markAsReceived : undefined,
        });
        window.dispatchEvent(new CustomEvent('balance-updated'));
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
          : 'Não foi possível salvar a receita.';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <form
        onSubmit={handleSubmit}
        noValidate
        data-testid="income-form"
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-2">
          <Label htmlFor={titleFieldId}>Título *</Label>
          <Input
            id={titleFieldId}
            type="text"
            maxLength={150}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Ex: Salário, Freelance, Aluguel recebido"
            aria-invalid={!isTitleValid && title.length > 0}
            data-testid="income-form-title"
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={descriptionFieldId}>Descrição (opcional)</Label>
          <Input
            id={descriptionFieldId}
            type="text"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Detalhes adicionais sobre o recebimento"
            data-testid="income-form-description"
          />
        </div>

        {!isEditing ? (
          <div className="flex flex-col gap-2">
            <Label>Tipo de receita *</Label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {TYPE_OPTIONS.map((option) => {
                const selected = type === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setType(option.value)}
                    data-testid={`income-form-type-${option.value}`}
                    className={cn(
                      'flex flex-col items-start gap-1 rounded-md border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      selected
                        ? 'border-emerald-500 bg-emerald-500/10'
                        : 'border-input bg-background hover:bg-accent/50',
                    )}
                  >
                    <span className="text-sm font-semibold">
                      {option.label}
                    </span>
                    <span className="text-muted-foreground text-[11px]">
                      {option.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor={amountFieldId}>
                {isRecurrent
                  ? 'Valor mensal (R$) *'
                  : isInstallment && !isEditing && amountInputMode === 'parcel'
                    ? 'Valor da parcela (R$) *'
                    : isInstallment
                      ? 'Valor total (R$) *'
                      : 'Valor (R$) *'}
              </Label>

              {isInstallment && !isEditing ? (
                <div className="bg-muted flex items-center gap-1 rounded-md p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setAmountInputMode('total')}
                    className={cn(
                      'rounded px-1.5 py-0.5 font-medium transition-colors',
                      amountInputMode === 'total'
                        ? 'bg-background text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    Total
                  </button>
                  <button
                    type="button"
                    onClick={() => setAmountInputMode('parcel')}
                    className={cn(
                      'rounded px-1.5 py-0.5 font-medium transition-colors',
                      amountInputMode === 'parcel'
                        ? 'bg-background text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    Por Parcela
                  </button>
                </div>
              ) : null}
            </div>

            <Input
              id={amountFieldId}
              type="text"
              inputMode="decimal"
              value={amountInput}
              onChange={(event) => setAmountInput(event.target.value)}
              placeholder="0,00"
              aria-invalid={!isAmountValid && amountInput.length > 0}
              data-testid="income-form-amount"
            />
            {isInstallment &&
            !isEditing &&
            amountInputMode === 'parcel' &&
            parsedAmountCents > 0 &&
            totalInstallments >= 2 ? (
              <p className="text-muted-foreground text-xs">
                Total das {totalInstallments} parcelas:{' '}
                <strong>{formatCurrency(totalAmountCents)}</strong>
              </p>
            ) : null}
            {isInstallment &&
            !isEditing &&
            amountInputMode === 'total' &&
            parsedAmountCents > 0 &&
            totalInstallments >= 2 ? (
              <p className="text-muted-foreground text-xs">
                {totalInstallments}x de aprox.{' '}
                <strong>
                  {formatCurrency(
                    Math.floor(totalAmountCents / totalInstallments),
                  )}
                </strong>
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor={categoryFieldId}>Categoria de Entrada *</Label>
              <button
                type="button"
                onClick={handleOpenNewCategoryModal}
                data-testid="income-form-new-category"
                className={cn(
                  'inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-medium hover:underline',
                  !hasPremiumAccess && availableCategories.length >= 3
                    ? 'font-semibold text-amber-400'
                    : 'text-primary',
                )}
              >
                {!hasPremiumAccess && availableCategories.length >= 3 ? (
                  <Lock aria-hidden="true" className="h-3 w-3" />
                ) : (
                  <Plus aria-hidden="true" className="h-3 w-3" />
                )}
                Nova categoria
              </button>
            </div>
            <select
              id={categoryFieldId}
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              data-testid="income-form-category"
              className="border-input bg-background ring-offset-background focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
            >
              <option value="">Selecione uma categoria</option>
              {availableCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {!isEditing ? (
          <div className="flex flex-col gap-2">
            <Label htmlFor={dueDateFieldId}>
              {isInstallment || isRecurrent
                ? 'Data do 1º recebimento *'
                : 'Data prevista de recebimento *'}
            </Label>
            <Input
              id={dueDateFieldId}
              type="date"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
              data-testid="income-form-due-date"
            />
          </div>
        ) : null}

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
              data-testid="income-form-installments"
            />
            {!isInstallmentsValid ? (
              <p className="text-destructive text-xs">
                Informe no mínimo 2 parcelas.
              </p>
            ) : null}
          </div>
        ) : null}

        {!isEditing && isSingle ? (
          <label
            htmlFor={markReceivedFieldId}
            className="border-border bg-muted/30 flex cursor-pointer items-center gap-2.5 rounded-md border px-3 py-2.5 text-sm"
          >
            <input
              id={markReceivedFieldId}
              type="checkbox"
              checked={markAsReceived}
              onChange={(event) => setMarkAsReceived(event.target.checked)}
              data-testid="income-form-mark-received"
              className="accent-emerald-500 h-4 w-4 rounded"
            />
            <span>Já entrou no saldo agora (marcar como recebida)</span>
          </label>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="text-destructive text-sm font-medium"
            data-testid="income-form-error"
          >
            {error}
          </p>
        ) : null}

        <div className="flex flex-col gap-2 pt-2 sm:flex-row-reverse">
          <Button
            type="submit"
            disabled={isSubmitting || !isFormValid}
            className="w-full sm:w-auto"
            data-testid="income-form-submit"
          >
            {isSubmitting ? (
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
            ) : (
              <Save aria-hidden="true" className="h-4 w-4" />
            )}
            {isEditing ? 'Salvar alterações' : 'Salvar receita'}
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
            <DialogTitle>Nova Categoria de Entrada</DialogTitle>
            <DialogDescription>
              Crie uma categoria de entrada sem sair do cadastro da sua receita.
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
