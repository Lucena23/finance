import { useNavigate } from 'react-router-dom';
import { Check, Crown, Wrench } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { usePlan } from '@/contexts/PlanContext';
import type { PremiumFeature } from '@/lib/api';

const FEATURE_TITLES: Record<PremiumFeature, { title: string; subtitle: string }> = {
  MONTH_HISTORY: {
    title: 'Visualize todos os seus meses',
    subtitle:
      'No plano Free você acessa o mês atual e o próximo. Com o 👑 Premium você desbloqueia todo o histórico e meses futuros.',
  },
  REPORTS: {
    title: 'Relatórios Financeiros em PDF',
    subtitle:
      'Exporte relatórios executivos sintéticos e analíticos em PDF com gráficos e divisão por membro.',
  },
  YEARLY_ANALYTICS: {
    title: 'Visão Anual Completa',
    subtitle:
      'Acompanhe a evolução dos 12 meses do ano e compare o desempenho mensal.',
  },
  CATEGORY_LIMIT: {
    title: 'Categorias Ilimitadas',
    subtitle:
      'O plano Free permite até 5 categorias de saída e 3 de entrada. Seja 👑 Premium para criar quantas categorias precisar.',
  },
  MEMBERS: {
    title: 'Adicione Membros e Participantes',
    subtitle:
      'No 👑 Premium você convida familiares, amigos, colegas de república ou parceiros para gerenciar e quitar contas em conjunto.',
  },
  BALANCE_HORIZON: {
    title: 'Horizonte de Saldos Diários',
    subtitle:
      'Veja dia a dia quando o caixa ficará positivo ou negativo nos próximos 3 a 6 meses e antecipe decisões financeiras.',
  },
  FAMILY_PLAN_EXPIRED: {
    title: 'O plano Premium desta conta expirou',
    subtitle:
      'Seus dados continuam salvos, mas contas de membros ficam em modo somente leitura até que o titular renove o 👑 Premium.',
  },
};

export function PremiumModal(): JSX.Element {
  const {
    modalState,
    closePremiumModal,
    isMaintenanceOpen,
    closeMaintenanceModal,
  } = usePlan();
  const navigate = useNavigate();

  const meta = modalState.feature
    ? FEATURE_TITLES[modalState.feature]
    : {
        title: 'Desbloqueie o 👑 Premium',
        subtitle:
          'Tenha controle financeiro completo de todos os meses, relatórios em PDF e acesso compartilhado para membros.',
      };

  const title = modalState.customTitle ?? meta.title;

  const handleGoToPlans = (): void => {
    closePremiumModal();
    navigate('/plans');
  };

  return (
    <>
      <Dialog
        open={modalState.open}
        onOpenChange={(open) => {
          if (!open) closePremiumModal();
        }}
      >
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full border border-amber-400/40 bg-amber-500/15 text-amber-400">
              <Crown className="h-6 w-6" />
            </div>
            <DialogTitle className="text-center text-lg font-bold">
              {title}
            </DialogTitle>
            <DialogDescription className="text-center text-sm">
              {meta.subtitle}
            </DialogDescription>
          </DialogHeader>

          <div className="my-2 flex flex-col gap-3">
            <ul className="space-y-2 rounded-lg border border-border bg-muted/40 p-3 text-xs text-foreground">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>Acesso liberado a todos os meses passados e futuros</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>Relatórios financeiros completos em PDF (Sintético e Analítico)</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>Categorias ilimitadas e adição de membros participantes</span>
              </li>
            </ul>

            <div className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2.5 text-center text-foreground">
              <p className="text-xs font-semibold text-amber-300">
                Plano Anual — menos de R$ 0,25 por dia
              </p>
              <p className="text-sm font-bold">
                Equivalente a R$ 7,49/mês no plano anual (ou R$ 12,95 no mensal)
              </p>
            </div>
          </div>

          <DialogFooter className="flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={closePremiumModal}
              className="w-full sm:w-auto"
            >
              Agora não
            </Button>
            <Button
              type="button"
              onClick={handleGoToPlans}
              className="w-full bg-gradient-to-r from-amber-400 to-yellow-500 font-bold text-slate-950 hover:brightness-110 sm:flex-1"
            >
              <Crown className="mr-1.5 h-4 w-4" />
              Ver planos Premium
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Checkout em Manutenção */}
      <Dialog
        open={isMaintenanceOpen}
        onOpenChange={(open) => {
          if (!open) closeMaintenanceModal();
        }}
      >
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full border border-amber-400/40 bg-amber-500/15 text-amber-400">
              <Wrench className="h-6 w-6" />
            </div>
            <DialogTitle className="text-center text-lg font-bold">
              Pagamento online em manutenção
            </DialogTitle>
            <DialogDescription className="text-center text-sm">
              Estamos finalizando a liberação do pagamento automático com PIX e Cartão (Mercado Pago) para sua total segurança. Em breve você poderá concluir sua assinatura diretamente por aqui!
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              onClick={closeMaintenanceModal}
              className="w-full"
            >
              Entendi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
