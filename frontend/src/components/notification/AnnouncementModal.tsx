import { useEffect, useState } from 'react';
import { Bell, Check, Loader2, Sparkles } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { notificationsApi, type SystemAnnouncement } from '@/lib/api';

const LAST_SEEN_STORAGE_KEY = 'aksurim_last_seen_announcement_id';

/**
 * Modal executivo de "Novidades e Melhorias do Sistema" (v1.3.1).
 *
 * Exibido automaticamente UMA ÚNICA VEZ para cada comunicado publicado pelo Admin Global.
 * Garante que 100% dos usuários (desktop, Android e iOS com ou sem push ativo)
 * fiquem cientes das melhorias assim que entrarem no sistema.
 */
export function AnnouncementModal(): JSX.Element | null {
  const [announcement, setAnnouncement] = useState<SystemAnnouncement | null>(null);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const { isSupported, permission, isSubscribed, isProcessing, enable } =
    usePushNotifications();

  const showPushCta = isSupported && !isSubscribed && permission !== 'denied';

  useEffect(() => {
    let mounted = true;

    void (async (): Promise<void> => {
      try {
        const latest = await notificationsApi.getLatestAnnouncement();
        if (!latest || !mounted) return;

        const lastSeenId = window.localStorage.getItem(LAST_SEEN_STORAGE_KEY);
        if (lastSeenId !== latest.id) {
          setAnnouncement(latest);
          setIsOpen(true);
        }
      } catch {
        // ignora se offline
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const handleDismiss = (): void => {
    if (announcement) {
      try {
        window.localStorage.setItem(LAST_SEEN_STORAGE_KEY, announcement.id);
      } catch {
        // storage indisponível
      }
    }
    setIsOpen(false);
  };

  const handleEnablePushAndDismiss = async (): Promise<void> => {
    try {
      await enable();
    } finally {
      handleDismiss();
    }
  };

  if (!announcement) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) handleDismiss(); }}>
      <DialogContent className="max-w-md sm:max-w-lg border-border/80 bg-card p-6 shadow-2xl">
        <DialogHeader className="space-y-2 text-left">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-0.5 text-xs font-bold text-amber-300">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Novidades do Sistema
            </span>
            {announcement.version && (
              <span className="rounded-md border border-border bg-muted/60 px-2 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground">
                v{announcement.version}
              </span>
            )}
          </div>

          <DialogTitle className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
            {announcement.title}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Comunicado oficial de atualização do PROSPERAKS (by Aksurim Software).
          </DialogDescription>
        </DialogHeader>

        <div className="my-2 max-h-[60vh] overflow-y-auto rounded-lg border border-border/60 bg-muted/20 p-4 text-xs leading-relaxed text-foreground/90 sm:text-sm">
          <div className="whitespace-pre-line space-y-2">
            {announcement.body}
          </div>
        </div>

        {showPushCta && (
          <div className="flex items-start gap-2.5 rounded-lg border border-[#06777F]/45 bg-[#0A262E]/70 px-3.5 py-2.5 text-xs text-slate-200">
            <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[#DAF043]" aria-hidden="true" />
            <p className="leading-relaxed">
              Ative os <strong className="text-white">alertas inteligentes</strong> para receber avisos antes de suas contas vencerem e acompanhar todas as novidades.
            </p>
          </div>
        )}

        <DialogFooter className="gap-2 pt-2">
          {showPushCta ? (
            <>
              <Button
                type="button"
                variant="ghost"
                disabled={isProcessing}
                onClick={handleDismiss}
                className="w-full text-muted-foreground hover:text-foreground sm:w-auto"
              >
                Agora não, só entrar
              </Button>
              <Button
                type="button"
                disabled={isProcessing}
                onClick={() => void handleEnablePushAndDismiss()}
                className="w-full bg-[#DAF043] font-bold text-[#11161A] shadow-md hover:brightness-95 sm:w-auto"
              >
                {isProcessing ? (
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Bell className="mr-1.5 h-4 w-4" aria-hidden="true" />
                )}
                Ativar alertas e entrar
              </Button>
            </>
          ) : (
            <Button
              type="button"
              onClick={handleDismiss}
              className="w-full bg-gradient-to-r from-amber-400 to-yellow-500 font-bold text-slate-950 shadow-md hover:brightness-110 sm:w-auto"
            >
              <Check className="mr-1.5 h-4 w-4" />
              Entendi, obrigado!
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
