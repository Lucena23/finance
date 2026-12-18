/**
 * AnnouncementModal.test.tsx — Testes unitários do onboarding de Web Push em 1 toque (v1.5.4).
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AnnouncementModal } from '@/components/notification/AnnouncementModal';
import type { PushPermissionState } from '@/lib/pwa';

const getLatestAnnouncementMock = vi.fn();
const enablePushMock = vi.fn();

let mockPushState: {
  isSupported: boolean;
  permission: PushPermissionState;
  isSubscribed: boolean;
  isProcessing: boolean;
} = {
  isSupported: true,
  permission: 'default',
  isSubscribed: false,
  isProcessing: false,
};

vi.mock('@/lib/api', () => ({
  notificationsApi: {
    getLatestAnnouncement: () => getLatestAnnouncementMock(),
  },
}));

vi.mock('@/hooks/usePushNotifications', () => ({
  usePushNotifications: () => ({
    ...mockPushState,
    error: null,
    enable: enablePushMock,
    disable: vi.fn(),
    clearError: vi.fn(),
  }),
}));

const MOCK_ANNOUNCEMENT = {
  id: 'ann-v154',
  title: 'Bem-vindo ao PROSPERAKS',
  body: 'Novidades disponíveis para sua família.',
  version: '1.5.4',
  createdAt: '2026-12-18T12:00:00.000Z',
};

describe('AnnouncementModal (Web Push 1-toque)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    getLatestAnnouncementMock.mockResolvedValue(MOCK_ANNOUNCEMENT);
    enablePushMock.mockResolvedValue(true);
    mockPushState = {
      isSupported: true,
      permission: 'default',
      isSubscribed: false,
      isProcessing: false,
    };
  });

  it('exibe CTA de 1 toque quando push ainda não está ativo e registra no localStorage ao ativar', async () => {
    const user = userEvent.setup();
    render(<AnnouncementModal />);

    const activateBtn = await screen.findByRole('button', {
      name: /Ativar alertas e entrar/i,
    });
    expect(activateBtn).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Agora não, só entrar/i }),
    ).toBeInTheDocument();

    await user.click(activateBtn);

    await waitFor(() => {
      expect(enablePushMock).toHaveBeenCalledTimes(1);
      expect(
        window.localStorage.getItem('aksurim_last_seen_announcement_id'),
      ).toBe('ann-v154');
    });
  });

  it('exibe apenas "Entendi, obrigado!" quando o dispositivo já possui push ativo', async () => {
    mockPushState = {
      isSupported: true,
      permission: 'granted',
      isSubscribed: true,
      isProcessing: false,
    };

    render(<AnnouncementModal />);

    const okBtn = await screen.findByRole('button', {
      name: /Entendi, obrigado!/i,
    });
    expect(okBtn).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Ativar alertas e entrar/i }),
    ).not.toBeInTheDocument();
  });
});
