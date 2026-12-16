import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LandingPage } from './LandingPage';

describe('LandingPage — PROSPERAKS', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });
  it('renderiza marca PROSPERAKS, slogan e oferta de 7 dias de acesso Premium sem termos proibidos', () => {
    const { container } = render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );

    expect(screen.getAllByAltText(/PROSPERAKS/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Organize hoje\. Prospere sempre!/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/7 dias de acesso Premium/i).length).toBeGreaterThan(0);

    const fullText = (container.textContent || '').toLowerCase();
    expect(fullText).not.toContain('sem cartão');
    expect(fullText).not.toContain('sem precisar de cartão');
    expect(fullText).not.toContain('aksurim controle');
    expect(fullText).not.toContain('ia-ksurim');
  });

  it('alterna corretamente os preços do plano Premium entre Anual, Semestral e Mensal', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );

    // Padrão Anual ativo
    expect(screen.getByText('R$ 7,49')).toBeInTheDocument();

    // Seleciona Semestral
    await user.click(screen.getByRole('tab', { name: /Semestral/i }));
    expect(screen.getByText('R$ 10,48')).toBeInTheDocument();

    // Seleciona Mensal
    await user.click(screen.getByRole('tab', { name: /Mensal/i }));
    expect(screen.getByText('R$ 12,95')).toBeInTheDocument();
  });

  it('expande e recolhe perguntas no acordeão de Dúvidas Frequentes', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );

    const faqButton = screen.getByRole('button', {
      name: /Funciona no celular e no computador\?/i,
    });
    expect(faqButton).toHaveAttribute('aria-expanded', 'false');

    await user.click(faqButton);
    expect(faqButton).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByText(/instalado como aplicativo \(PWA\) direto na tela inicial/i),
    ).toBeInTheDocument();
  });
});
