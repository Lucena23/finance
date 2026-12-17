import { useEffect, useRef } from 'react';

const MODAL_STATE_KEY = '__prosperaksModalId';
let modalInstanceCounter = 0;

function getModalIdFromHistory(): number | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const state: unknown = window.history.state;
  if (typeof state !== 'object' || state === null) {
    return null;
  }

  const candidate = (state as Record<string, unknown>)[MODAL_STATE_KEY];
  return typeof candidate === 'number' ? candidate : null;
}

/**
 * Empilha uma entrada temporária no History API enquanto um modal/drawer/chat
 * está aberto para que o botão "Voltar" nativo do celular (Android `<`) feche
 * apenas o overlay atual, sem sair da rota ou encerrar o PWA.
 */
export function useModalBackHandler(open: boolean, onClose: () => void): void {
  const modalIdRef = useRef<number | null>(null);
  if (modalIdRef.current === null) {
    modalInstanceCounter += 1;
    modalIdRef.current = modalInstanceCounter;
  }
  const modalId = modalIdRef.current;

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const isOpenRef = useRef(open);
  isOpenRef.current = open;

  const isMountedRef = useRef(true);
  const hasPushedRef = useRef(false);
  const closedByPopStateRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!open || typeof window === 'undefined' || !window.history?.pushState) {
      return;
    }

    const rawState: unknown = window.history.state;
    const baseState: Record<string, unknown> =
      typeof rawState === 'object' && rawState !== null
        ? { ...(rawState as Record<string, unknown>) }
        : {};

    if (getModalIdFromHistory() !== modalId) {
      window.history.pushState({ ...baseState, [MODAL_STATE_KEY]: modalId }, '');
    }
    hasPushedRef.current = true;
    closedByPopStateRef.current = false;

    const handlePopState = (): void => {
      if (!hasPushedRef.current) {
        return;
      }

      if (getModalIdFromHistory() !== modalId) {
        hasPushedRef.current = false;
        closedByPopStateRef.current = true;
        onCloseRef.current();
      }
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);

      if (hasPushedRef.current && !closedByPopStateRef.current) {
        window.setTimeout(() => {
          if (
            (!isOpenRef.current || !isMountedRef.current) &&
            hasPushedRef.current &&
            getModalIdFromHistory() === modalId
          ) {
            hasPushedRef.current = false;
            window.history.back();
          }
        }, 0);
      }
    };
  }, [open, modalId]);
}
