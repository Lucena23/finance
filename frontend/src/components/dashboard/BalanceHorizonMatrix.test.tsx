/**
 * BalanceHorizonMatrix.test.tsx — Testes unitários do Horizonte de Saldos (v1.5.0).
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BalanceHorizonMatrix } from '@/components/dashboard/BalanceHorizonMatrix';
import type { BalanceHorizonResponse } from '@/lib/api';

const horizonMock = vi.fn<() => Promise<BalanceHorizonResponse>>();
const openPremiumModalMock = vi.fn();
let mockHasPremiumAccess = true;

const SAMPLE_HORIZON: BalanceHorizonResponse = {
  startingBalance: 200000,
  generatedAt: '2026-11-30T12:00:00.000Z',
  firstNegativeDate: '2026-12-05',
  lowestProjectedBalance: -45000,
  months: [
    {
      year: 2026,
      month: 12,
      days: [
        {
          day: 1,
          date: '2026-12-01',
          dayIncome: 100000,
          dayExpense: 0,
          projectedBalance: 300000,
          isNegative: false,
          isPast: false,
          isToday: true,
        },
        {
          day: 5,
          date: '2026-12-05',
          dayIncome: 0,
          dayExpense: 345000,
          projectedBalance: -45000,
          isNegative: true,
          isPast: false,
          isToday: false,
        },
      ],
    },
  ],
};

vi.mock('@/contexts/PlanContext', () => ({
  usePlan: () => ({
    hasPremiumAccess: mockHasPremiumAccess,
    openPremiumModal: openPremiumModalMock,
  }),
}));

vi.mock('@/lib/api', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api')>('@/lib/api');
  return {
    ...actual,
    balanceApi: {
      ...actual.balanceApi,
      horizon: (...args: unknown[]) => horizonMock(...(args as [])),
    },
  };
});

describe('BalanceHorizonMatrix', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockHasPremiumAccess = true;
    horizonMock.mockResolvedValue(SAMPLE_HORIZON);
  });

  it('renderiza colunas de meses, alerta de data negativa e detalhe ao clicar em um dia', async () => {
    const user = userEvent.setup();
    render(<BalanceHorizonMatrix />);

    await waitFor(() => {
      expect(screen.getByTestId('balance-horizon-card')).toBeInTheDocument();
    });

    expect(screen.getByText('Dez/26')).toBeInTheDocument();
    expect(screen.getByTestId('horizon-negative-alert')).toHaveTextContent(
      '05/12/2026',
    );

    const negCell = screen.getByTestId('horizon-cell-2026-12-05');
    expect(negCell).toBeInTheDocument();
    expect(negCell.textContent).toContain('R$');
    expect(negCell.textContent).not.toContain('k');

    await user.click(negCell);

    expect(screen.getByTestId('horizon-day-detail')).toHaveTextContent(
      'Dia 05/12/2026',
    );
  });

  it('exibe paywall sem chamar a API quando conta é Free', async () => {
    const user = userEvent.setup();
    mockHasPremiumAccess = false;

    render(<BalanceHorizonMatrix />);

    expect(screen.getByTestId('balance-horizon-paywall')).toBeInTheDocument();
    expect(horizonMock).not.toHaveBeenCalled();

    await user.click(screen.getByTestId('horizon-unlock-button'));
    expect(openPremiumModalMock).toHaveBeenCalledWith('BALANCE_HORIZON');
  });
});
