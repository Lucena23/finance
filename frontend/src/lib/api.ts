/**
 * api.ts — Cliente HTTP tipado do frontend Finanças Aksurim.
 *
 * Encapsula o Axios com:
 *  - Injeção automática do Bearer token (JWT) em todas as requisições.
 *  - Tratamento padronizado de erros da API.
 *  - Tipagem ponta-a-ponta dos contratos REST (ARCHITECTURE §3.2).
 *
 * REGRA (§8.1): proibido o uso de `any`. Todos os payloads são tipados.
 *
 * TAREFA 9: A persistência do token JWT foi migrada de `localStorage` para
 * `sessionStorage`. Isso garante que, ao fechar a aba/navegador, a sessão
 * seja encerrada (comportamento esperado pelo produto — BLUEPRINT §4).
 *
 * NOTA SOBRE WEB PUSH: A subscription de Web Push NÃO reside no storage do
 * frontend — ela é mantida pelo navegador no `pushManager` do Service Worker
 * (persistente e independente do storage de sessão). Portanto, a migração
 * para `sessionStorage` NÃO causa regressão nas subscriptions de push: o
 * registro no backend (POST /notifications/subscribe) continua válido e o
 * navegador segue entregando os eventos `push` ao Service Worker mesmo após
 * o fechamento da aba. O `sessionStorage` apenas controla a sessão de UI.
 */

import axios, {
  AxiosError,
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';

import {
  API_BASE_URL,
  AUTH_TOKEN_STORAGE_KEY,
  CategoryType,
  ExpenseRecurrenceStatus,
  ExpenseType,
  HTTP_TIMEOUT_MS,
  IncomeRecurrenceStatus,
  IncomeStatus,
  IncomeType,
  PaymentStatus,
  Role,
  RolloverAction,
} from './constants';

// ═══════════════════════════════════════════
// TIPOS DE DOMÍNIO (espelho dos contratos REST)
// ═══════════════════════════════════════════

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  initials: string;
  avatarColor: string;
  familyAccountId: string;
  familyName?: string;
  isEmailVerified: boolean;
  /**
   * Flag de Admin Global (RN-15 / TAREFA 28).
   * Quando `true`, o usuário enxerga a aba "Painel Aksurim" na navegação.
   * NÃO confundir com `Role.ADMIN` (chefe de família).
   */
  isGlobalAdmin?: boolean;
}

export interface AuthResponse {
  accessToken: string;
  user: SafeUser;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  whatsapp?: string;
  password: string;
  familyName: string;
  ownerCpf: string;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
  type?: CategoryType;
  familyAccountId: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentItem {
  id: string;
  expenseId: string;
  dueDate: string;
  installmentNumber: number;
  totalInstallments: number;
  expectedAmount: number;
  paidAmount: number | null;
  paidAt: string | null;
  paidById: string | null;
  status: PaymentStatus;
  skippedAt?: string | null;
  skippedById?: string | null;
  skippedReason?: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  expense?: {
    title: string;
    categoryId: string;
  };
}

/**
 * Badge do pagador (RN-08 / §8.8) — hidratado pelo backend em uma única query
 * (sem N+1). Presente na fila, no histórico e na resposta de quitação.
 */
export interface PayerBadge {
  initials: string;
  avatarColor: string;
}

export interface PaymentItemWithPayer extends PaymentItem {
  paidBy: PayerBadge | null;
}

export interface SkippedPaymentItemWithDetails extends PaymentItem {
  expense: {
    id: string;
    title: string;
    categoryId: string;
    type: string;
    category: {
      id: string;
      name: string;
      color: string;
      icon: string;
    };
  };
  skippedBy: {
    id: string;
    name: string;
    initials: string;
    avatarColor: string;
  } | null;
}

export interface Expense {
  id: string;
  title: string;
  description: string | null;
  type: ExpenseType;
  totalAmount: number;
  statusRecurrence: ExpenseRecurrenceStatus;
  categoryId: string;
  familyAccountId: string;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface ExpenseWithItems extends Expense {
  paymentItems: PaymentItem[];
}

/**
 * Fila de pagamentos pendentes agrupada por urgência (RN-06 / §8.5).
 *
 * TAREFA 13: cada item carrega o badge do pagador (`paidBy`) já hidratado,
 * permitindo exibir imediatamente as iniciais de quem quitou sem refetch.
 */
export interface PaymentQueue {
  overdue: PaymentItemWithPayer[];
  currentMonth: PaymentItemWithPayer[];
  upcoming: PaymentItemWithPayer[];
}

export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
}

export type PaymentDifferenceHandling =
  | 'PARTIAL'
  | 'DISCOUNT'
  | 'INTEREST'
  | 'READJUSTMENT';

export interface PayItemPayload {
  paidAmount: number;
  paidAt: string;
  notes?: string;
  differenceHandling?: PaymentDifferenceHandling;
}

export interface InterestItemSummary {
  title: string;
  interestAmount: number;
  paidAmount: number;
}

export interface DashboardSummary {
  totalPaidMonth: number;
  totalPendingMonth: number;
  totalInterestMonth?: number;
  interestCount?: number;
  interestItems?: InterestItemSummary[];
  totalDiscountMonth?: number;
  discountCount?: number;
  overdueCount?: number;
  totalOverdueMonth?: number;
  totalReceivedIncomeMonth?: number;
  totalPendingIncomeMonth?: number;
  currentRealBalance?: number;
  projectedEndOfMonthBalance?: number;
  memberBreakdown: {
    userId: string;
    name: string;
    initials: string;
    avatarColor: string;
    totalPaid: number;
  }[];
}

export interface CategoryDistribution {
  categoryId: string;
  name: string;
  color: string;
  totalAmount: number;
  percentage: number;
}

export interface MonthlyEvolution {
  month: number;
  totalPaid: number;
  totalPending: number;
  totalIncome?: number;
}

export interface PushSubscriptionPayload {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

/**
 * Payload do formulário de Suporte (TAREFA 20 / RN-14).
 * O `familyAccountId` NÃO é enviado — o escopo é derivado do JWT no backend.
 */
export interface SupportMessagePayload {
  subject: string;
  message: string;
  contact?: string;
}

/**
 * Resposta do endpoint POST /support (TAREFA 21).
 */
export interface SupportMessageResult {
  delivered: boolean;
  message: string;
}

/**
 * Métricas globais do Painel Aksurim (TAREFA 25 / TAREFA 28).
 * Espelho do contrato `AdminGlobalMetrics` do backend.
 */
export interface AdminGlobalMetrics {
  totalFamilies: number;
  totalUsers: number;
  totalActiveUsers: number;
  totalExpenses: number;
  totalPaidAmount: number;
  totalPendingAmount: number;
  familiesCreatedLast30Days: number;
  usersCreatedLast30Days: number;
}

/**
 * Lead comercial exportável (TAREFA 27 / RN-15).
 * O CPF é SEMPRE mascarado (***.***.XXX-XX) — LGPD / §5.5.
 */
export interface AdminLead {
  familyAccountId: string;
  familyName: string;
  ownerCpfMasked: string;
  userName: string;
  userEmail: string;
  userWhatsapp: string | null;
  userRole: string;
  isEmailVerified: boolean;
  createdAt: string;
  planStatus?: PlanStatus;
  planDaysLeft?: number | null;
  billingCycle?: BillingCycle | null;
}

/**
 * Formatos de exportação de leads suportados (TAREFA 27).
 */
export type LeadExportFormat = 'pdf' | 'csv';

// ═══════════════════════════════════════════
// TIPOS DO MODELO FREEMIUM (v1.2)
// ═══════════════════════════════════════════

export type PlanStatus = 'TRIAL' | 'PREMIUM' | 'GRACE' | 'FREE';

export type BillingCycle = 'MONTHLY' | 'SEMIANNUAL' | 'ANNUAL';

export type PremiumFeature =
  | 'MONTH_HISTORY'
  | 'REPORTS'
  | 'YEARLY_ANALYTICS'
  | 'CATEGORY_LIMIT'
  | 'MEMBERS'
  | 'BALANCE_HORIZON'
  | 'FAMILY_PLAN_EXPIRED';

export interface MonthPeriod {
  month: number;
  year: number;
}

export interface PlanInfo {
  familyName?: string;
  status: PlanStatus;
  hasPremiumAccess: boolean;
  trialEndsAt: string | null;
  premiumEndsAt: string | null;
  currentPeriodEndsAt: string | null;
  daysLeft: number | null;
  billingCycle: BillingCycle | null;
  isTrialOfferEligible: boolean;
  limits: {
    maxCategories: number | null;
    allowedPeriods: MonthPeriod[] | null;
  };
}

export interface LockedMonthSummary {
  month: number;
  year: number;
  count: number;
  totalAmount: number;
}

export type AdminPlanAction = 'GRANT_PREMIUM' | 'EXTEND_TRIAL' | 'REVOKE';

export interface UpdateFamilyPlanPayload {
  action: AdminPlanAction;
  billingCycle?: BillingCycle;
  trialDays?: number;
}

export type CheckoutPaymentMode =
  | 'CARD_RECURRING'
  | 'PIX_ONCE'
  | 'CHECKOUT_PRO'
  | 'PIX_DIRECT'
  | 'CARD_DIRECT';

export type SubscriptionTxStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'AUTHORIZED'
  | 'CANCELLED'
  | 'REFUNDED'
  | 'REJECTED';

export interface PlanPricingItem {
  id: BillingCycle;
  name: string;
  amountCents: number;
  equivalentMonthlyCents: number;
  discountPercent: number;
  popular: boolean;
}

export interface FamilySubscriptionSummary {
  paymentsEnabled: boolean;
  mpPublicKey: string;
  ownerCpf: string;
  termsVersion: string;
  pricing: PlanPricingItem[];
  hasActiveRecurring: boolean;
  activePreapprovalId: string | null;
  canCancelRecurring: boolean;
  canRequestCdcRefund: boolean;
  cdcRefundDeadline: string | null;
  refundableTransactionId: string | null;
  refundableAmountCents: number | null;
  latestTransactions: Array<{
    id: string;
    billingCycle: BillingCycle;
    paymentMode: CheckoutPaymentMode;
    amountCents: number;
    status: SubscriptionTxStatus;
    refundedAmountCents: number | null;
    approvedAt: string | null;
    createdAt: string;
  }>;
}

export interface CheckoutSessionResult {
  transactionId: string;
  checkoutUrl: string;
  billingCycle: BillingCycle;
  paymentMode: CheckoutPaymentMode;
  amountCents: number;
  status?: SubscriptionTxStatus;
  pixQrCode?: string | null;
  pixQrCodeBase64?: string | null;
  plan?: PlanInfo;
}

export interface AdminTransactionView {
  id: string;
  familyAccountId: string;
  userId: string;
  billingCycle: BillingCycle;
  paymentMode: CheckoutPaymentMode;
  amountCents: number;
  status: SubscriptionTxStatus;
  mpPaymentId: string | null;
  mpPreapprovalId: string | null;
  mpPreferenceId: string | null;
  checkoutUrl: string | null;
  refundedAmountCents: number | null;
  refundedAt: string | null;
  approvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  familyName: string;
  userEmail: string;
  userName: string;
}

export interface SystemAnnouncement {
  id: string;
  title: string;
  body: string;
  version: string | null;
  pushSentCount: number;
  createdAt: string;
}

export interface NotificationPreferences {
  systemUpdates: boolean;
}

export interface PublishAnnouncementResult {
  announcement: SystemAnnouncement;
  pushSentCount: number;
  pushFailedCount: number;
}

/**
 * Erro normalizado da API — expõe status HTTP, código e recurso Premium bloqueado.
 */
export class ApiError extends Error {
  public readonly status: number;
  public readonly path?: string;
  public readonly code?: string;
  public readonly feature?: PremiumFeature;

  constructor(
    message: string,
    status: number,
    path?: string,
    code?: string,
    feature?: PremiumFeature,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.path = path;
    this.code = code;
    this.feature = feature;
  }
}

// ═══════════════════════════════════════════
// GERENCIAMENTO DE TOKEN (sessionStorage — TAREFA 9)
// ═══════════════════════════════════════════

/**
 * Recupera o token JWT persistido no sessionStorage.
 *
 * O sessionStorage é limpo automaticamente pelo navegador ao fechar a aba,
 * garantindo que a sessão não persista entre visitas (BLUEPRINT §4).
 */
export function getAuthToken(): string | null {
  try {
    return window.sessionStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * Persiste o token JWT no sessionStorage.
 */
export function setAuthToken(token: string): void {
  try {
    window.sessionStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
  } catch {
    /* storage indisponível — ignora silenciosamente */
  }
}

/**
 * Remove o token JWT do sessionStorage.
 */
export function clearAuthToken(): void {
  try {
    window.sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    /* storage indisponível — ignora silenciosamente */
  }
}

// ═══════════════════════════════════════════
// INSTÂNCIA AXIOS
// ═══════════════════════════════════════════

export const httpClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: HTTP_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Injeção automática do Bearer token em cada requisição.
httpClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig): InternalAxiosRequestConfig => {
    const token = getAuthToken();

    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`);
    }

    return config;
  },
);

// Normalização de erros da API.
httpClient.interceptors.response.use(
  (response: AxiosResponse): AxiosResponse => response,
  (
    error: AxiosError<{
      message?: string | string[];
      code?: string;
      feature?: PremiumFeature;
    }>,
  ): Promise<never> => {
    const status = error.response?.status ?? 0;
    const rawMessage = error.response?.data?.message;
    const code = error.response?.data?.code;
    const feature = error.response?.data?.feature;
    const message = Array.isArray(rawMessage)
      ? rawMessage.join(', ')
      : (rawMessage ??
        error.message ??
        'Erro inesperado na comunicação com a API.');

    if (status === 401 && typeof window !== 'undefined') {
      const requestUrl = error.config?.url ?? '';
      const isPublicAuthRoute =
        requestUrl.includes('/auth/login') ||
        requestUrl.includes('/auth/register') ||
        requestUrl.includes('/auth/resend-verification');

      if (!isPublicAuthRoute) {
        window.dispatchEvent(new CustomEvent('auth-expired'));
      }
    }

    if (status === 402 && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('plan-updated'));
    }

    return Promise.reject(
      new ApiError(message, status, error.config?.url, code, feature),
    );
  },
);

// ═══════════════════════════════════════════
// HELPERS TIPADOS
// ═══════════════════════════════════════════

async function get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const response = await httpClient.get<T>(url, config);
  return response.data;
}

async function post<T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const response = await httpClient.post<T>(url, body, config);
  return response.data;
}

async function patch<T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const response = await httpClient.patch<T>(url, body, config);
  return response.data;
}

async function del<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const response = await httpClient.delete<T>(url, config);
  return response.data;
}

/**
 * Dispara o download de um arquivo binário (PDF/CSV) a partir de uma rota
 * autenticada. O Bearer token é injetado pelo interceptor do httpClient.
 *
 * TAREFA 27: usada pela exportação de leads do Painel Aksurim.
 */
async function downloadFile(
  url: string,
  filename: string,
  config?: AxiosRequestConfig,
): Promise<void> {
  const response = await httpClient.get<Blob>(url, {
    ...config,
    responseType: 'blob',
  });

  const blobUrl = window.URL.createObjectURL(response.data);
  const anchor = document.createElement('a');
  anchor.href = blobUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(blobUrl);
}

// ═══════════════════════════════════════════
// API TIPADA POR MÓDULO
// ═══════════════════════════════════════════

export const authApi = {
  login: (payload: LoginPayload): Promise<AuthResponse> =>
    post<AuthResponse>('/auth/login', payload),
  register: (payload: RegisterPayload): Promise<AuthResponse> =>
    post<AuthResponse>('/auth/register', payload),
  resendVerification: (): Promise<{ message: string; cooldownSeconds: number }> =>
    post<{ message: string; cooldownSeconds: number }>('/auth/resend-verification'),
  forgotPassword: (payload: { email: string }): Promise<{ message: string }> =>
    post<{ message: string }>('/auth/forgot-password', payload),
  resetPassword: (payload: { token: string; newPassword: string }): Promise<{ message: string }> =>
    post<{ message: string }>('/auth/reset-password', payload),
};

export const usersApi = {
  list: (): Promise<SafeUser[]> => get<SafeUser[]>('/users'),
  create: (payload: {
    name: string;
    email: string;
    password: string;
    role: Role;
    avatarColor: string;
  }): Promise<SafeUser> => post<SafeUser>('/users', payload),
  update: (
    id: string,
    payload: { name?: string; avatarColor?: string; role?: Role },
  ): Promise<SafeUser> => patch<SafeUser>(`/users/${id}`, payload),
  remove: (id: string): Promise<void> => del<void>(`/users/${id}`),
};

export const categoriesApi = {
  list: (type?: CategoryType): Promise<Category[]> =>
    get<Category[]>('/categories', type ? { params: { type } } : undefined),
  create: (payload: {
    name: string;
    color: string;
    icon: string;
    type?: CategoryType;
  }): Promise<Category> => post<Category>('/categories', payload),
  update: (
    id: string,
    payload: { name?: string; color?: string; icon?: string },
  ): Promise<Category> => patch<Category>(`/categories/${id}`, payload),
  remove: (id: string): Promise<void> => del<void>(`/categories/${id}`),
};

export const expensesApi = {
  list: (params?: {
    type?: ExpenseType;
    categoryId?: string;
    page?: number;
    limit?: number;
  }): Promise<Paginated<Expense>> =>
    get<Paginated<Expense>>('/expenses', { params }),
  getById: (id: string): Promise<ExpenseWithItems> =>
    get<ExpenseWithItems>(`/expenses/${id}`),
  create: (payload: {
    title: string;
    description?: string;
    type: ExpenseType;
    totalAmount: number;
    categoryId: string;
    dueDate: string;
    totalInstallments?: number;
  }): Promise<ExpenseWithItems> => post<ExpenseWithItems>('/expenses', payload),
  update: (
    id: string,
    payload: {
      title?: string;
      description?: string;
      categoryId?: string;
      totalAmount?: number;
    },
  ): Promise<Expense> => patch<Expense>(`/expenses/${id}`, payload),
  remove: (id: string): Promise<void> => del<void>(`/expenses/${id}`),
  restore: (id: string): Promise<Expense> =>
    post<Expense>(`/expenses/${id}/restore`),
  cancelRecurrence: (id: string): Promise<Expense> =>
    post<Expense>(`/expenses/${id}/cancel-recurrence`),
};

export const paymentItemsApi = {
  queue: (params?: {
    month?: number;
    year?: number;
    paidById?: string;
  }): Promise<PaymentQueue> =>
    get<PaymentQueue>('/payment-items/queue', { params }),
  history: (params?: {
    month?: number;
    year?: number;
    paidById?: string;
    categoryId?: string;
    page?: number;
    limit?: number;
  }): Promise<Paginated<PaymentItemWithPayer>> =>
    get<Paginated<PaymentItemWithPayer>>('/payment-items/history', { params }),
  pay: (id: string, payload: PayItemPayload): Promise<PaymentItemWithPayer> =>
    patch<PaymentItemWithPayer>(`/payment-items/${id}/pay`, payload),
  undoPay: (id: string): Promise<PaymentItem> =>
    patch<PaymentItem>(`/payment-items/${id}/undo-pay`, {}),
  updateExpectedAmount: (
    id: string,
    expectedAmount: number,
  ): Promise<PaymentItem> =>
    patch<PaymentItem>(`/payment-items/${id}`, { expectedAmount }),
  skipped: (params?: {
    month?: number;
    year?: number;
  }): Promise<SkippedPaymentItemWithDetails[]> =>
    get<SkippedPaymentItemWithDetails[]>('/payment-items/skipped', { params }),
  skip: (id: string, payload?: { reason?: string }): Promise<PaymentItem> =>
    patch<PaymentItem>(`/payment-items/${id}/skip`, payload ?? {}),
  restore: (id: string): Promise<PaymentItem> =>
    patch<PaymentItem>(`/payment-items/${id}/restore`, {}),
};

export const dashboardApi = {
  summary: (params: {
    month: number;
    year: number;
  }): Promise<DashboardSummary> =>
    get<DashboardSummary>('/dashboard/summary', { params }),
  categoryDistribution: (params: {
    month: number;
    year: number;
  }): Promise<CategoryDistribution[]> =>
    get<CategoryDistribution[]>('/dashboard/category-distribution', { params }),
  monthlyEvolution: (params: {
    year: number;
  }): Promise<MonthlyEvolution[]> =>
    get<MonthlyEvolution[]>('/dashboard/monthly-evolution', { params }),
};

export const notificationsApi = {
  subscribe: (payload: PushSubscriptionPayload): Promise<{ id: string }> =>
    post<{ id: string }>('/notifications/subscribe', payload),
  unsubscribe: (endpoint: string): Promise<void> =>
    del<void>('/notifications/subscribe', { data: { endpoint } }),
  getPreferences: (): Promise<NotificationPreferences> =>
    get<NotificationPreferences>('/notifications/preferences'),
  updatePreferences: (payload: NotificationPreferences): Promise<NotificationPreferences> =>
    patch<NotificationPreferences>('/notifications/preferences', payload),
  getLatestAnnouncement: (): Promise<SystemAnnouncement | null> =>
    get<SystemAnnouncement | null>('/notifications/announcements/latest'),
};

export interface ChatTurnPayload {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatMessagePayload {
  message: string;
  sessionId?: string;
  history?: ChatTurnPayload[];
}

export interface SupportChatResult {
  reply: string;
  quickReplies?: string[];
  isCommercialClose?: boolean;
  isUpsell?: boolean;
}

export interface PublicSupportFormPayload {
  name: string;
  email: string;
  contact?: string;
  subject: string;
  message: string;
}

/**
 * Suporte ao cliente via Telegram e IA-ksurim (v1.4.0).
 * O backend é o único que fala com a API do Telegram e DeepSeek.
 */
export const supportApi = {
  send: (payload: SupportMessagePayload): Promise<SupportMessageResult> =>
    post<SupportMessageResult>('/support', payload),
  chatPublic: (payload: ChatMessagePayload): Promise<SupportChatResult> =>
    post<SupportChatResult>('/support/public/chat', payload),
  sendPublicForm: (payload: PublicSupportFormPayload): Promise<SupportMessageResult> =>
    post<SupportMessageResult>('/support/public/form', payload),
  chatAuthenticated: (payload: ChatMessagePayload): Promise<SupportChatResult> =>
    post<SupportChatResult>('/support/chat', payload),
};

export const planApi = {
  get: (): Promise<PlanInfo> => get<PlanInfo>('/plan'),
  lockedSummary: (params: {
    month: number;
    year: number;
  }): Promise<LockedMonthSummary> =>
    get<LockedMonthSummary>('/plan/locked-summary', { params }),
  subscriptionSummary: (): Promise<FamilySubscriptionSummary> =>
    get<FamilySubscriptionSummary>('/plan/subscription'),
  createCheckout: (payload: {
    billingCycle: BillingCycle;
    paymentMode: CheckoutPaymentMode;
    acceptedTerms: boolean;
    cardToken?: string;
    paymentMethodId?: string;
    issuerId?: string;
    installments?: number;
    payerCpf?: string;
    cardholderName?: string;
    deviceSessionId?: string;
  }): Promise<CheckoutSessionResult> =>
    post<CheckoutSessionResult>('/plan/checkout', payload),
  syncTransaction: (
    id: string,
  ): Promise<{ status: SubscriptionTxStatus; plan: PlanInfo }> =>
    get<{ status: SubscriptionTxStatus; plan: PlanInfo }>(
      `/plan/transactions/${id}/sync`,
    ),
  cancelSubscription: (): Promise<{
    cancelled: boolean;
    message: string;
    plan: PlanInfo;
  }> =>
    post<{ cancelled: boolean; message: string; plan: PlanInfo }>(
      '/plan/subscription/cancel',
      {},
    ),
  requestCdcRefund: (): Promise<{
    refunded: boolean;
    message: string;
    plan: PlanInfo;
  }> =>
    post<{ refunded: boolean; message: string; plan: PlanInfo }>(
      '/plan/subscription/refund',
      {},
    ),
};

export const reportsApi = {
  exportCsv: (startDate?: string, endDate?: string): Promise<void> => {
    const params =
      startDate && endDate
        ? `?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`
        : '';
    const filename =
      startDate && endDate
        ? `Dados_Aksurim_${startDate}_a_${endDate}.csv`
        : 'Dados_Aksurim_Controle.csv';
    return downloadFile(`/reports/csv${params}`, filename);
  },
};

/**
 * Painel Aksurim — Admin Global (TAREFA 25 / TAREFA 27 / TAREFA 28 / RN-15).
 *
 * Todas as rotas exigem `isGlobalAdmin === true` no JWT (GlobalAdminGuard).
 * Role.ADMIN (chefe de família) NÃO tem acesso a estas rotas.
 */
export const adminApi = {
  /** Métricas globais: total de clientes, ativos por período e volumes. */
  metrics: (): Promise<AdminGlobalMetrics> =>
    get<AdminGlobalMetrics>('/admin/metrics'),

  /** Lista de leads comerciais (CPF mascarado) para exibição no painel. */
  leads: (): Promise<AdminLead[]> => get<AdminLead[]>('/admin/leads'),

  /** Atualiza manualmente o plano de uma família (Admin Global). */
  updateFamilyPlan: (
    familyAccountId: string,
    payload: UpdateFamilyPlanPayload,
  ): Promise<PlanInfo> =>
    patch<PlanInfo>(`/admin/families/${familyAccountId}/plan`, payload),

  /** Lista transações de assinatura do Mercado Pago (Admin Global). */
  transactions: (): Promise<AdminTransactionView[]> =>
    get<AdminTransactionView[]>('/admin/transactions'),

  /** Remove transações PENDING abandonadas (Admin Global). */
  clearPendingTransactions: (): Promise<{ deletedCount: number }> =>
    del<{ deletedCount: number }>('/admin/transactions/pending'),

  /** Executa estorno Total ou Parcial no Mercado Pago (Admin Global). */
  refundTransaction: (
    transactionId: string,
    payload?: { amountCents?: number; reason?: string },
  ): Promise<{ refunded: boolean; refundedAmountCents: number; plan: PlanInfo }> =>
    post<{ refunded: boolean; refundedAmountCents: number; plan: PlanInfo }>(
      `/admin/transactions/${transactionId}/refund`,
      payload ?? {},
    ),

  /** Lista histórico de comunicados publicados (Admin Global — v1.3.1). */
  announcements: (): Promise<SystemAnnouncement[]> =>
    get<SystemAnnouncement[]>('/admin/announcements'),

  /** Publica comunicado e dispara Web Push de novidades (Admin Global — v1.3.1). */
  publishAnnouncement: (payload: {
    title: string;
    body: string;
    version?: string;
    sendPush?: boolean;
  }): Promise<PublishAnnouncementResult> =>
    post<PublishAnnouncementResult>('/admin/announcements', payload),

  /**
   * Exporta os leads em PDF ou CSV (TAREFA 27).
   * Dispara o download do arquivo no navegador.
   */
  exportLeads: (format: LeadExportFormat): Promise<void> =>
    downloadFile(
      `/admin/leads/export?format=${format}`,
      `aksurim-leads.${format}`,
    ),
};

export interface Income {
  id: string;
  title: string;
  description: string | null;
  type: IncomeType;
  totalAmount: number;
  statusRecurrence: IncomeRecurrenceStatus;
  categoryId: string;
  familyAccountId: string;
  createdById: string;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface IncomeItem {
  id: string;
  incomeId: string;
  dueDate: string;
  installmentNumber: number;
  totalInstallments: number;
  expectedAmount: number;
  receivedAmount: number | null;
  receivedAt: string | null;
  receivedById: string | null;
  status: IncomeStatus;
  skippedAt?: string | null;
  skippedById?: string | null;
  skippedReason?: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export type IncomeWithItems = Income & { incomeItems: IncomeItem[] };

export interface IncomeItemWithDetails extends IncomeItem {
  income: {
    title: string;
    categoryId: string;
    type: IncomeType;
    category: {
      id: string;
      name: string;
      color: string;
      icon: string;
    };
  };
  receivedBy: {
    id: string;
    name: string;
    initials: string;
    avatarColor: string;
  } | null;
  skippedBy?: {
    id: string;
    name: string;
    initials: string;
    avatarColor: string;
  } | null;
}

export interface MonthlyIncomeItems {
  pending: IncomeItemWithDetails[];
  received: IncomeItemWithDetails[];
  skipped?: IncomeItemWithDetails[];
}

export interface PaginatedIncomes {
  data: Income[];
  total: number;
  page: number;
}

export interface BalanceAdjustmentInfo {
  id: string;
  previousBalance: number;
  newBalance: number;
  deltaAmount: number;
  notes: string | null;
  createdAt: string;
  adjustedBy: {
    id: string;
    name: string;
    initials: string;
    avatarColor: string;
  };
}

export interface BalanceSummary {
  year: number;
  month: number;
  openingBalance: number;
  totalReceivedMonth: number;
  totalPendingIncomeMonth: number;
  totalPaidMonth: number;
  totalPendingExpenseMonth: number;
  totalAdjustmentsMonth: number;
  currentRealBalance: number;
  projectedEndOfMonthBalance: number;
  needsRolloverConfirmation: boolean;
  previousPeriod: { month: number; year: number } | null;
  previousMonthClosingBalance: number;
  lastAdjustment: BalanceAdjustmentInfo | null;
}

export interface HorizonDayCell {
  day: number;
  date: string;
  dayIncome: number;
  dayExpense: number;
  projectedBalance: number;
  isNegative: boolean;
  isPast: boolean;
  isToday: boolean;
}

export interface HorizonMonthColumn {
  year: number;
  month: number;
  days: HorizonDayCell[];
}

export interface BalanceHorizonResponse {
  startingBalance: number;
  generatedAt: string;
  firstNegativeDate: string | null;
  lowestProjectedBalance: number;
  months: HorizonMonthColumn[];
}

export const incomesApi = {
  list: (params?: {
    type?: IncomeType;
    categoryId?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedIncomes> =>
    get<PaginatedIncomes>('/incomes', { params }),
  getById: (id: string): Promise<IncomeWithItems> =>
    get<IncomeWithItems>(`/incomes/${id}`),
  create: (payload: {
    title: string;
    description?: string;
    type: IncomeType;
    totalAmount: number;
    categoryId: string;
    dueDate: string;
    totalInstallments?: number;
    markAsReceived?: boolean;
  }): Promise<IncomeWithItems> => post<IncomeWithItems>('/incomes', payload),
  update: (
    id: string,
    payload: {
      title?: string;
      description?: string;
      categoryId?: string;
      totalAmount?: number;
    },
  ): Promise<Income> => patch<Income>(`/incomes/${id}`, payload),
  remove: (id: string): Promise<void> => del<void>(`/incomes/${id}`),
  cancelRecurrence: (id: string): Promise<Income> =>
    post<Income>(`/incomes/${id}/cancel-recurrence`),
};

export const incomeItemsApi = {
  listMonth: (params: {
    month: number;
    year: number;
  }): Promise<MonthlyIncomeItems> =>
    get<MonthlyIncomeItems>('/income-items/month', { params }),
  receive: (
    id: string,
    payload: {
      receivedAmount: number;
      receivedAt?: string;
      notes?: string;
    },
  ): Promise<IncomeItemWithDetails> =>
    patch<IncomeItemWithDetails>(`/income-items/${id}/receive`, payload),
  undoReceive: (id: string): Promise<IncomeItem> =>
    patch<IncomeItem>(`/income-items/${id}/undo-receive`),
  update: (
    id: string,
    payload: { expectedAmount?: number; dueDate?: string; notes?: string },
  ): Promise<IncomeItem> => patch<IncomeItem>(`/income-items/${id}`, payload),
  skip: (id: string, payload?: { reason?: string }): Promise<IncomeItem> =>
    patch<IncomeItem>(`/income-items/${id}/skip`, payload ?? {}),
  restore: (id: string): Promise<IncomeItem> =>
    patch<IncomeItem>(`/income-items/${id}/restore`, {}),
};

export const balanceApi = {
  summary: (params?: {
    month?: number;
    year?: number;
  }): Promise<BalanceSummary> =>
    get<BalanceSummary>('/balance/summary', params ? { params } : undefined),
  adjust: (payload: {
    newBalance: number;
    month?: number;
    year?: number;
    notes?: string;
  }): Promise<BalanceSummary> => post<BalanceSummary>('/balance/adjust', payload),
  rollover: (payload: {
    action: RolloverAction;
    customBalance?: number;
    month?: number;
    year?: number;
  }): Promise<BalanceSummary> =>
    post<BalanceSummary>('/balance/rollover', payload),
  horizon: (months?: number): Promise<BalanceHorizonResponse> =>
    get<BalanceHorizonResponse>(
      '/balance/horizon',
      months ? { params: { months } } : undefined,
    ),
};

/**
 * Barrel de conveniência — acesso unificado à API tipada.
 */
export const api = {
  auth: authApi,
  users: usersApi,
  categories: categoriesApi,
  expenses: expensesApi,
  paymentItems: paymentItemsApi,
  incomes: incomesApi,
  incomeItems: incomeItemsApi,
  balance: balanceApi,
  dashboard: dashboardApi,
  notifications: notificationsApi,
  support: supportApi,
  plan: planApi,
  reports: reportsApi,
  admin: adminApi,
};
