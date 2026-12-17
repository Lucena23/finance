/**
 * constants.ts — Constantes globais do frontend Finanças Aksurim.
 *
 * Centraliza valores de configuração reutilizáveis (URL base da API,
 * chaves de storage, enums espelhados do backend) evitando strings
 * mágicas espalhadas pelo código.
 */

/** Versão semântica (SemVer) oficial da aplicação em produção. */
export const APP_VERSION = '1.5.0';

/** Prefixo global da API REST (ARCHITECTURE §3.2). */
const rawApiBaseUrl =
  (
    import.meta.env.VITE_API_BASE_URL ||
    import.meta.env.VITE_API_URL ||
    '/api/v1'
  ).trim();
export const API_BASE_URL: string =
  rawApiBaseUrl.replace(/\/+$/, '') || '/api/v1';

/**
 * Chave de persistência do token JWT no sessionStorage (TAREFA 9).
 * O sessionStorage encerra a sessão ao fechar a aba/navegador.
 */
export const AUTH_TOKEN_STORAGE_KEY = 'aksurim.auth.token';

/**
 * Chave de persistência do usuário autenticado no sessionStorage (TAREFA 9).
 */
export const AUTH_USER_STORAGE_KEY = 'aksurim.auth.user';

/**
 * Chave de persistência do timestamp da última atividade do usuário
 * para controle de expiração por inatividade (Idle Timeout) em PWAs e abas restauradas.
 */
export const AUTH_LAST_ACTIVITY_STORAGE_KEY = 'aksurim.auth.lastActivity';

/**
 * Tempo máximo de inatividade permitido antes de encerrar a sessão (30 minutos).
 * Garante segurança padrão FinTech mesmo quando o navegador ("Continuar de onde parei")
 * ou o SO mobile (PWA em segundo plano) preserva o sessionStorage.
 */
export const SESSION_IDLE_TIMEOUT_MS = 30 * 60 * 1000;

/** Timeout padrão das requisições HTTP (ms). */
export const HTTP_TIMEOUT_MS = 15000;

/**
 * Papéis de usuário (espelho do enum Role do Prisma — RN-03).
 */
export const Role = {
  ADMIN: 'ADMIN',
  MEMBER: 'MEMBER',
} as const;
export type Role = (typeof Role)[keyof typeof Role];

/**
 * Tipos de despesa (espelho do enum ExpenseType do Prisma — RN-05).
 */
export const ExpenseType = {
  SINGLE: 'SINGLE',
  INSTALLMENT: 'INSTALLMENT',
  RECURRENT: 'RECURRENT',
} as const;
export type ExpenseType = (typeof ExpenseType)[keyof typeof ExpenseType];

/**
 * Status de recorrência (espelho do enum ExpenseRecurrenceStatus do Prisma).
 */
export const ExpenseRecurrenceStatus = {
  ACTIVE: 'ACTIVE',
  CANCELLED: 'CANCELLED',
} as const;
export type ExpenseRecurrenceStatus =
  (typeof ExpenseRecurrenceStatus)[keyof typeof ExpenseRecurrenceStatus];

/**
 * Status de pagamento (espelho do enum PaymentStatus do Prisma — RN-07).
 */
export const PaymentStatus = {
  PENDING: 'PENDING',
  PAID: 'PAID',
  SKIPPED: 'SKIPPED',
} as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

/**
 * Tipo de categoria financeira: despesa (Saída) ou receita (Entrada).
 */
export const CategoryType = {
  EXPENSE: 'EXPENSE',
  INCOME: 'INCOME',
} as const;
export type CategoryType = (typeof CategoryType)[keyof typeof CategoryType];

/**
 * Modalidade da receita (espelho do enum IncomeType do Prisma).
 */
export const IncomeType = {
  SINGLE: 'SINGLE',
  INSTALLMENT: 'INSTALLMENT',
  RECURRENT: 'RECURRENT',
} as const;
export type IncomeType = (typeof IncomeType)[keyof typeof IncomeType];

/**
 * Status do contrato de recorrência de receita.
 */
export const IncomeRecurrenceStatus = {
  ACTIVE: 'ACTIVE',
  CANCELLED: 'CANCELLED',
} as const;
export type IncomeRecurrenceStatus =
  (typeof IncomeRecurrenceStatus)[keyof typeof IncomeRecurrenceStatus];

/**
 * Status de recebimento da parcela/ocorrência de receita.
 */
export const IncomeStatus = {
  PENDING: 'PENDING',
  RECEIVED: 'RECEIVED',
  SKIPPED: 'SKIPPED',
} as const;
export type IncomeStatus = (typeof IncomeStatus)[keyof typeof IncomeStatus];

/**
 * Ações disponíveis no modal de virada de mês (RN de saldo).
 */
export const RolloverAction = {
  CARRY_OVER: 'CARRY_OVER',
  ADJUST: 'ADJUST',
  RESET: 'RESET',
} as const;
export type RolloverAction = (typeof RolloverAction)[keyof typeof RolloverAction];

/**
 * Agrupamentos visuais da fila de pagamentos por urgência (RN-06 / §8.5).
 */
export const QueueGroup = {
  OVERDUE: 'overdue',
  CURRENT_MONTH: 'currentMonth',
  UPCOMING: 'upcoming',
} as const;
export type QueueGroup = (typeof QueueGroup)[keyof typeof QueueGroup];

/**
 * Mapa de cores (classes Tailwind) por agrupamento de urgência da fila.
 * 🔴 Em atraso · 🟠 Mês atual · 🔵 Futuros.
 */
export const QUEUE_GROUP_COLORS: Record<QueueGroup, string> = {
  [QueueGroup.OVERDUE]: 'text-red-600',
  [QueueGroup.CURRENT_MONTH]: 'text-orange-500',
  [QueueGroup.UPCOMING]: 'text-blue-600',
};

/** Locale padrão para formatação de moeda e datas (pt-BR). */
export const DEFAULT_LOCALE = 'pt-BR';

/** Timezone padrão do produto (BRT/BRST — §8.11). */
export const DEFAULT_TIMEZONE = 'America/Sao_Paulo';
