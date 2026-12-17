import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useModalBackHandler } from './useModalBackHandler';

describe('useModalBackHandler', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.history.replaceState({ page: 'payments' }, '', '/queue');
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('empilha estado no history ao abrir e fecha o modal via popstate (botão Voltar) sem sair da rota', () => {
    const onClose = vi.fn();

    renderHook(({ open }) => useModalBackHandler(open, onClose), {
      initialProps: { open: true },
    });

    expect(window.history.state).toEqual(
      expect.objectContaining({
        page: 'payments',
        __prosperaksModalId: expect.any(Number),
      }),
    );

    act(() => {
      window.history.replaceState({ page: 'payments' }, '', '/queue');
      window.dispatchEvent(new PopStateEvent('popstate', { state: { page: 'payments' } }));
    });

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(window.location.pathname).toBe('/queue');
  });

  it('remove a entrada temporária com history.back() ao fechar pelo botão X sem chamar onClose novamente', () => {
    const onClose = vi.fn();
    const backSpy = vi.spyOn(window.history, 'back').mockImplementation(() => undefined);

    const { rerender } = renderHook(({ open }) => useModalBackHandler(open, onClose), {
      initialProps: { open: true },
    });

    rerender({ open: false });

    act(() => {
      vi.runAllTimers();
    });

    expect(backSpy).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });
});
