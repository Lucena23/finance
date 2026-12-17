/**
 * MonthRolloverModal.test.tsx — Testes unitários do modal de virada de mês (v1.5.0).
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MonthRolloverModal } from '@/components/balance/MonthRolloverModal';
import type { BalanceSummary } from '@/lib/api';
import { Role, RolloverAction } from '@/lib/constants';

const confirmRolloverMock = vi.fn();
let mockRole: Role = Role.ADMIN;
let mockHasPremiumAccess = true;

const BASE_SUMMARY: BalanceSummary = {
  year: 2026,
  month: 12,
  openingBalance: 0,
  totalReceivedMonth: 0,
  totalPendingIncomeMonth: 0,
  totalPaidMonth: 0,
  totalPendingExpenseMonth: 0,
  totalAdjustmentsMonth: 0,
  currentRealBalance: 0,
  projectedEndOfMonthBalance: 0,
  needsRolloverConfirmation: true,
  previousPeriod: { month: 11, year: 2026 },
  previousMonthClosingBalance: 150050,
  lastAdjustment: null,
};

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    isAuthenticated: true,
    user: {
      id: 'user-1',
      name: 'Jo',
      email: 'jo@test.com',
      initials: 'JO',
      avatarColor: '#00ff00',
      role: mockRole,
      familyAccountId: 'fam-1',
      isGlobalAdmin: false,
    },
  }),
}));

vi.mock('@/contexts/PlanContext', () => ({
  usePlan: () => ({
    hasPremiumAccess: mockHasPremiumAccess,
    openPremiumModal: vi.fn(),
  }),
}));

vi.mock('@/hooks/useBalance', () => ({
  useBalance: () => ({
    summary: BASE_SUMMARY,
    isLoading: false,
    error: null,
    isMutating: false,
    refetch: vi.fn(),
    adjustBalance: vi.fn(),
    confirmRollover: confirmRolloverMock,
  }),
}));

describe('MonthRolloverModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    mockRole = Role.ADMIN;
    mockHasPremiumAccess = true;
    confirmRolloverMock.mockResolvedValue({
      ...BASE_SUMMARY,
      needsRolloverConfirmation: false,
    });
  });

  it('exibe o modal quando needsRolloverConfirmation é true e confirma CARRY_OVER', async () => {
    const user = userEvent.setup();
    render(<MonthRolloverModal />);

    expect(screen.getByTestId('month-rollover-modal')).toBeInTheDocument();
    expect(screen.getByText(/Virada de Mês \(12\/2026\)/)).toBeInTheDocument();

    await user.click(screen.getByTestId('rollover-confirm-button'));

    await waitFor(() => {
      expect(confirmRolloverMock).toHaveBeenCalledWith({
        action: RolloverAction.CARRY_OVER,
        customBalance: undefined,
        month: 12,
        year: 2026,
      });
    });
  });

  it('envia ADJUST com customBalance em centavos ao escolher saldo manual', async () => {
    const user = userEvent.setup();
    render(<MonthRolloverModal />);

    await user.click(screen.getByTestId('rollover-option-ADJUST'));
    const input = screen.getByTestId('rollover-custom-balance-input');
    await user.clear(input);
    await user.type(input, '3250,75');
    await user.click(screen.getByTestId('rollover-confirm-button'));

    await waitFor(() => {
      expect(confirmRolloverMock).toHaveBeenCalledWith({
        action: RolloverAction.ADJUST,
        customBalance: 325075,
        month: 12,
        year: 2026,
      });
    });
  });

  it('envia RESET ao escolher zerar saldo', async () => {
    const user = userEvent.setup();
    render(<MonthRolloverModal />);

    await user.click(screen.getByTestId('rollover-option-RESET'));
    await user.click(screen.getByTestId('rollover-confirm-button'));

    await waitFor(() => {
      expect(confirmRolloverMock).toHaveBeenCalledWith({
        action: RolloverAction.RESET,
        customBalance: undefined,
        month: 12,
        year: 2026,
      });
    });
  });

  it('não exibe o modal para membro somente leitura sem acesso Premium', () => {
    mockRole = Role.MEMBER;
    mockHasPremiumAccess = false;
    render(<MonthRolloverModal />);

    expect(
      screen.queryByTestId('month-rollover-modal'),
    ).not.toBeInTheDocument();
  });
});
