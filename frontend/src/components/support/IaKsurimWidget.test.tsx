import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IaKsurimWidget } from './IaKsurimWidget';

vi.mock('@/lib/api', async () => {
  const actual = await vi.importActual('@/lib/api');
  return {
    ...actual,
    supportApi: {
      chatPublic: vi.fn().mockResolvedValue({
        reply: 'Olá! Como posso ajudar você no teste?',
        quickReplies: ['💎 Conhecer Planos'],
      }),
      chatAuthenticated: vi.fn().mockResolvedValue({
        reply: 'Olá assinante! Como posso te ajudar?',
        quickReplies: ['📊 Dúvidas no Painel'],
      }),
      sendPublicForm: vi.fn().mockResolvedValue({
        delivered: true,
        message: 'Enviado com sucesso',
      }),
    },
  };
});

describe('IaKsurimWidget (Prosper IA)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza o botão flutuante da Prosper IA', () => {
    render(
      <MemoryRouter>
        <IaKsurimWidget isPublic />
      </MemoryRouter>,
    );

    expect(screen.getByLabelText('Atendimento Prosper IA')).toBeInTheDocument();
  });

  it('abre a janela de chat ao clicar no botão', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <IaKsurimWidget isPublic />
      </MemoryRouter>,
    );

    const button = screen.getByLabelText('Atendimento Prosper IA');
    await user.click(button);

    expect(screen.getByText('Prosper IA')).toBeInTheDocument();
    expect(screen.getByText(/assistente de suporte e navegação/i)).toBeInTheDocument();
  });

  it('permite alternar para a visão de formulário formal', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <IaKsurimWidget isPublic />
      </MemoryRouter>,
    );

    await user.click(screen.getByLabelText('Atendimento Prosper IA'));
    await user.click(screen.getByTitle('Formulário Formal'));

    expect(screen.getByText('Abertura de Chamado Formal')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Ex: Carlos Eduardo')).toBeInTheDocument();
  });

  it('exibe pulso vivo apenas quando logado (isPublic=false) e oculta ao abrir o chat', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <MemoryRouter>
        <IaKsurimWidget isPublic />
      </MemoryRouter>,
    );

    expect(screen.queryByTestId('prosper-ia-live-pulse')).not.toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <IaKsurimWidget isPublic={false} />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('prosper-ia-live-pulse')).toBeInTheDocument();

    await user.click(screen.getByLabelText('Atendimento Prosper IA'));
    expect(screen.queryByTestId('prosper-ia-live-pulse')).not.toBeInTheDocument();
  });
});
