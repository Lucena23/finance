import { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  CalendarRange,
  Check,
  CheckCircle2,
  ChevronDown,
  Crown,
  FileText,
  GraduationCap,
  HeartHandshake,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  Wallet,
  XCircle,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { HeroProductShowcase } from '@/components/landing/HeroProductShowcase';
import { LANDING_MEDIA, type LandingMediaSlot } from '@/components/landing/landing-media';
import { InstallAppButton } from '@/components/pwa/InstallAppButton';
import { IaKsurimWidget } from '@/components/support/IaKsurimWidget';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';

type PlanCycle = 'ANNUAL' | 'SEMIANNUAL' | 'MONTHLY';

interface PricingConfig {
  id: PlanCycle;
  label: string;
  discountBadge?: string;
  topBadge: string;
  monthlyEquivalent: string;
  billingNote: string;
}

const PRICING_CYCLES: Record<PlanCycle, PricingConfig> = {
  ANNUAL: {
    id: 'ANNUAL',
    label: 'Anual',
    discountBadge: 'Economize 42%',
    topBadge: 'MAIS ESCOLHIDO · MENOS DE R$ 0,25/DIA',
    monthlyEquivalent: 'R$ 7,49',
    billingNote: 'Total R$ 89,90 por ano (em até 3x no cartão ou à vista no Pix)',
  },
  SEMIANNUAL: {
    id: 'SEMIANNUAL',
    label: 'Semestral',
    discountBadge: 'Economize 19%',
    topBadge: 'ECONOMIZE 19% NO SEMESTRE',
    monthlyEquivalent: 'R$ 10,48',
    billingNote: 'Total R$ 62,90 a cada 6 meses (em até 2x no cartão ou via Pix)',
  },
  MONTHLY: {
    id: 'MONTHLY',
    label: 'Mensal',
    topBadge: 'FLEXIBILIDADE MENSAL',
    monthlyEquivalent: 'R$ 12,95',
    billingNote: 'Cobrado mensalmente via Pix ou Cartão de Crédito',
  },
};

const TARGET_AUDIENCES = [
  {
    icon: HeartHandshake,
    title: 'Casais e Famílias',
    description:
      'Contas da casa divididas com clareza, histórico de quem pagou e saldo real conferido sem atritos.',
  },
  {
    icon: Briefcase,
    title: 'Uso Individual e Autônomos',
    description:
      'Previsão diária de saldo cruzando ganhos e compromissos para nunca ser pego de surpresa.',
  },
  {
    icon: GraduationCap,
    title: 'Repúblicas e Amigos',
    description:
      'Rateio transparente entre moradores, viagens e eventos sem precisar cobrar no grupo de mensagens.',
  },
  {
    icon: Users,
    title: 'Grupos e Projetos',
    description:
      'Controle centralizado de entradas e saídas com relatórios consultivos prontos para compartilhar.',
  },
] as const;

const SPREADSHEET_PAINS = [
  'Você começa motivado em janeiro e abandona as anotações em fevereiro.',
  'Só descobre que faltou dinheiro quando o boleto já venceu com juros.',
  'Ninguém em casa sabe exatamente o que já foi pago ou quem quitou.',
  'Fórmulas quebram e não enviam nenhum aviso para o seu celular.',
] as const;

const PROSPERAKS_WINS = [
  'Horizonte de Saldos mostra o dia exato de qualquer aperto com meses de antecedência.',
  'Pagamentos e Entradas em 1 toque, com Saldo Real conferido a qualquer momento.',
  'Participantes compartilhados no próprio celular com registro de quem pagou e recebeu.',
  'Alertas diários + PDF Consultivo com Raio-X da sua renda pronto em segundos.',
] as const;

const FREE_FEATURES = [
  'Mês atual e próximo mês sempre liberados',
  'Controle integrado de entradas, saídas e saldo real',
  'Até 5 categorias de saída e 3 categorias de entrada',
  'Exportação dos dados em planilha CSV (LGPD)',
  'Participantes convidados em modo leitura',
] as const;

const PREMIUM_FEATURES = [
  'Ambiente 100% livre de anúncios em todas as telas',
  'Horizonte de Saldos Diários completo (3 e 6 meses)',
  'Todos os meses passados e futuros totalmente desbloqueados',
  'Relatórios Consultivos em PDF (Sintético e Analítico) + CSV',
  'Categorias ilimitadas para saídas e entradas',
  'Participantes colaborativos com auditoria de baixas e saldo',
  'Atendimento prioritário 24/7 com a Prosper IA e nossa equipe técnica',
] as const;

const FAQ_ITEMS = [
  {
    question: 'Preciso conectar minha conta bancária ou informar senhas de banco?',
    answer:
      'Não. Sua segurança e privacidade vêm em primeiro lugar: você registra apenas o que deseja acompanhar (entradas, contas e saldo conferido), sem expor senhas bancárias ou conexões abertas, em total conformidade com a LGPD.',
  },
  {
    question: 'Como funcionam os 7 dias de acesso Premium e o Plano Gratuito?',
    answer:
      'Assim que você cria sua conta, o sistema libera automaticamente 7 dias de acesso Premium para experimentar todos os recursos avançados, incluindo Horizonte de Saldos e relatórios PDF. Depois disso, você escolhe um ciclo Premium ou continua usando normalmente o Plano Gratuito sem perder nenhum lançamento.',
  },
  {
    question: 'Funciona no celular e no computador?',
    answer:
      'Sim. O PROSPERAKS funciona direto no navegador do computador, Android ou iPhone e pode ser instalado como aplicativo (PWA) direto na tela inicial do celular com alertas diários de vencimento.',
  },
  {
    question: 'Posso usar em conjunto com meu cônjuge, família ou amigos?',
    answer:
      'Sim. Você pode convidar participantes para o mesmo espaço financeiro e acompanhar em tempo real quem quitou cada conta, quem recebeu uma entrada, quem dispensou um item no mês e quem conferiu o saldo real.',
  },
  {
    question: 'Como funciona o pagamento e o cancelamento ou reembolso?',
    answer:
      'Você assina dentro da própria conta via Pix instantâneo ou Cartão de Crédito com segurança PCI-DSS do Mercado Pago. Caso desista da primeira assinatura em até 7 dias corridos, solicita o reembolso integral em 1 clique direto pelo menu Meu Plano, conforme o Art. 49 do CDC.',
  },
] as const;

interface PillarPreviewProps {
  media: LandingMediaSlot;
  fallback: JSX.Element;
}

function PillarMediaFrame({ media, fallback }: PillarPreviewProps): JSX.Element {
  if (media.videoSrc) {
    return (
      <div className="mb-5 overflow-hidden rounded-xl border border-[#164654] bg-[#11161A]">
        <video
          src={media.videoSrc}
          poster={media.posterSrc ?? undefined}
          aria-label={media.alt}
          autoPlay
          loop
          muted
          playsInline
          className="aspect-video w-full object-cover"
        />
      </div>
    );
  }

  if (media.imageSrc) {
    return (
      <div className="relative mb-5 overflow-hidden rounded-xl border border-[#164654] bg-[#11161A]">
        <img
          src={media.imageSrc}
          alt={media.alt}
          width={1280}
          height={720}
          loading="lazy"
          decoding="async"
          className="aspect-video w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#06777F]/0 via-transparent to-[#DAF043]/10 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        />
      </div>
    );
  }

  return (
    <div className="mb-5 rounded-xl border border-[#164654] bg-[#11161A] p-4">
      {fallback}
    </div>
  );
}

export function LandingPage(): JSX.Element {
  const [selectedCycle, setSelectedCycle] = useState<PlanCycle>('ANNUAL');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const activeCycle = PRICING_CYCLES[selectedCycle];

  return (
    <div className="min-h-screen bg-[#11161A] font-sans text-white selection:bg-[#DAF043] selection:text-[#0A262E]">
      {/* HEADER STICKY */}
      <header className="sticky top-0 z-50 w-full border-b border-[#164654] bg-[#0A262E]/90 backdrop-blur-md">
        <div className="container mx-auto flex h-16 items-center justify-between gap-4 px-4">
          <Link to="/" className="flex items-center">
            <img
              src="/logo-white.png"
              alt="PROSPERAKS"
              className="h-7 w-auto object-contain sm:h-8 md:h-9"
            />
          </Link>

          <nav
            aria-label="Navegação da página"
            className="hidden items-center gap-6 text-sm font-medium text-slate-300 md:flex"
          >
            <a href="#como-funciona" className="transition-colors hover:text-[#DAF043]">
              Como funciona
            </a>
            <a href="#comparativo" className="transition-colors hover:text-[#DAF043]">
              Comparativo
            </a>
            <a href="#planos" className="transition-colors hover:text-[#DAF043]">
              Planos
            </a>
            <a href="#duvidas" className="transition-colors hover:text-[#DAF043]">
              Dúvidas
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/login"
              className="rounded-full px-3 py-1.5 text-sm font-medium text-slate-200 transition-colors hover:bg-white/5 hover:text-white"
            >
              Entrar
            </Link>
            <Link to="/register">
              <Button className="rounded-full bg-[#DAF043] px-4 text-xs font-extrabold text-[#0A262E] shadow-md transition-all hover:brightness-95 sm:px-6 sm:text-sm">
                Começar agora
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* SEÇÃO 1 — HERO DE CONVERSÃO */}
        <section className="relative overflow-hidden pb-20 pt-12 sm:pt-16 lg:pt-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-1/2 h-[540px] w-[900px] -translate-x-1/2 rounded-full bg-[#06777F]/20 blur-[130px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-24 left-1/2 h-[260px] w-[520px] -translate-x-1/2 rounded-full bg-[#DAF043]/10 blur-[110px]"
          />

          <div className="relative z-10 container mx-auto px-4 text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#DAF043]/40 bg-[#0A262E]/90 px-4 py-1.5 text-xs font-semibold text-[#DAF043] shadow-sm sm:text-sm">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>Organize hoje. Prospere sempre! · 7 dias de acesso Premium</span>
            </div>

            <h1 className="mx-auto mb-5 max-w-4xl text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl lg:leading-[1.1]">
              Chega de pagar juros por esquecer uma conta.
              <span className="mt-2 block text-[#DAF043]">
                Veja hoje quanto vai sobrar no seu bolso.
              </span>
            </h1>

            <p className="mx-auto mb-8 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              O <strong className="text-white">PROSPERAKS</strong> reúne suas entradas, saídas,
              saldo real e previsão dos próximos 6 meses em um só lugar — simples para usar sozinho,
              em casal, em família ou em grupo.
            </p>

            {/* CTAs PRINCIPAIS */}
            <div className="mb-5 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
              <Link to="/register" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  className="group flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#DAF043] px-8 text-base font-extrabold text-[#0A262E] shadow-lg transition-all hover:brightness-95 sm:h-14 sm:w-auto sm:text-lg"
                >
                  Ativar meus 7 dias Premium
                  <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>

              <Link to="/login" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  variant="outline"
                  className="h-12 w-full rounded-full border-[#164654] bg-[#171F26] px-8 text-base font-semibold text-white hover:border-[#06777F] hover:bg-[#0A262E] sm:h-14 sm:w-auto sm:text-lg"
                >
                  Já tenho conta
                </Button>
              </Link>
            </div>

            <div className="mx-auto mb-7 max-w-xs">
              <InstallAppButton label="Instalar App no Celular" />
            </div>

            {/* BARRA DE CONFIANÇA (SEM MENÇÃO A CARTÃO) */}
            <div className="mb-12 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-400 sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-[#DAF043]" />
                Pronto em 30 segundos
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Smartphone className="h-4 w-4 text-[#DAF043]" />
                Celular (PWA) e Computador
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#DAF043]" />
                Sem senha de banco (privacidade total)
              </span>
            </div>

            {/* VITRINE DO PRODUTO */}
            <HeroProductShowcase />
          </div>
        </section>

        {/* SEÇÃO 2 — PARA QUEM É O PROSPERAKS */}
        <section className="border-t border-[#164654]/80 bg-[#0A262E]/35 py-16 sm:py-20">
          <div className="container mx-auto max-w-6xl px-4">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#DAF043]">
                Simples na prática
              </p>
              <h2 className="mb-3 text-2xl font-extrabold text-white sm:text-4xl">
                Feito para quem precisa de clareza, não de planilhas complicadas
              </h2>
              <p className="text-sm text-slate-300 sm:text-base">
                Adapta-se à sua rotina financeira — do orçamento pessoal à divisão de despesas da
                casa inteira.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {TARGET_AUDIENCES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-[#164654] bg-[#171F26] p-6 transition-all hover:-translate-y-1 hover:border-[#06777F]"
                  >
                    <div className="mb-4 inline-flex rounded-xl bg-[#0A262E] p-3 text-[#DAF043] border border-[#164654]">
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="mb-2 text-lg font-bold text-white">{item.title}</h3>
                    <p className="text-sm leading-relaxed text-slate-400">{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SEÇÃO 3 — COMPARATIVO DIRETO: PODE COMPARAR */}
        <section id="comparativo" className="border-t border-[#164654]/80 py-16 sm:py-24">
          <div className="container mx-auto max-w-5xl px-4">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <span className="mb-3 inline-block rounded-full bg-[#DAF043] px-4 py-1 text-xs font-extrabold uppercase tracking-wider text-[#0A262E]">
                Pode Comparar
              </span>
              <h2 className="mb-3 text-2xl font-extrabold text-white sm:text-4xl">
                Por que sair das anotações soltas hoje mesmo?
              </h2>
              <p className="text-sm text-slate-400 sm:text-base">
                Veja a diferença entre tentar lembrar de tudo na mão e ter o PROSPERAKS trabalhando
                por você todos os dias.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {/* LADO ESQUERDO — PLANILHAS */}
              <div className="rounded-2xl border border-[#164654] bg-[#171F26] p-6 sm:p-8">
                <div className="mb-6 flex items-center justify-between border-b border-[#164654] pb-4">
                  <span className="text-lg font-bold text-slate-200">
                    Planilhas e anotações soltas
                  </span>
                  <span className="rounded-full bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300">
                    Desgaste mensal
                  </span>
                </div>

                <ul className="space-y-4">
                  {SPREADSHEET_PAINS.map((pain) => (
                    <li key={pain} className="flex items-start gap-3 text-sm text-slate-300">
                      <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                      <span>{pain}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* LADO DIREITO — PROSPERAKS */}
              <div className="rounded-2xl border-2 border-[#DAF043]/60 bg-[#0A262E] p-6 shadow-[0_20px_60px_rgba(6,119,127,0.22)] sm:p-8">
                <div className="mb-6 flex items-center justify-between border-b border-[#164654] pb-4">
                  <img
                    src="/logo-white.png"
                    alt="PROSPERAKS"
                    className="h-6 w-auto object-contain"
                  />
                  <span className="rounded-full bg-[#DAF043] px-3 py-1 text-xs font-extrabold text-[#0A262E]">
                    Controle real
                  </span>
                </div>

                <ul className="space-y-4">
                  {PROSPERAKS_WINS.map((win) => (
                    <li key={win} className="flex items-start gap-3 text-sm text-white">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#DAF043]" />
                      <span>{win}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* SEÇÃO 4 — OS 4 PILARES DO PRODUTO */}
        <section
          id="como-funciona"
          className="border-t border-[#164654]/80 bg-[#0A262E]/30 py-16 sm:py-24"
        >
          <div className="container mx-auto max-w-6xl px-4">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#DAF043]">
                Tudo em um só lugar
              </p>
              <h2 className="mb-3 text-2xl font-extrabold text-white sm:text-4xl">
                Quatro ferramentas que mudam sua rotina financeira
              </h2>
              <p className="text-sm text-slate-400 sm:text-base">
                Pensado para qualquer pessoa entender em segundos e manter o controle todos os
                meses.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {/* PILAR 1 — HORIZONTE DE SALDOS */}
              <article className="group rounded-2xl border border-[#164654] bg-[#171F26] p-6 transition-colors hover:border-[#06777F]">
                <PillarMediaFrame
                  media={LANDING_MEDIA.horizon}
                  fallback={
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="font-semibold text-white">Projeção diária de caixa</span>
                        <span className="text-[#DAF043] font-semibold">3 e 6 meses</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/15 p-2">
                          <span className="block text-[10px] text-slate-300">Dia 10</span>
                          <strong className="text-emerald-300">R$ 5.630</strong>
                        </div>
                        <div className="rounded-lg border border-rose-500/40 bg-rose-500/20 p-2">
                          <span className="block text-[10px] text-slate-200">Dia 25</span>
                          <strong className="text-rose-200">-R$ 490</strong>
                        </div>
                        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/15 p-2">
                          <span className="block text-[10px] text-slate-300">Dia 30</span>
                          <strong className="text-emerald-300">R$ 2.410</strong>
                        </div>
                      </div>
                    </div>
                  }
                />
                <div className="mb-2 flex items-center gap-2.5">
                  <div className="rounded-lg bg-[#0A262E] p-2 text-[#DAF043] border border-[#164654]">
                    <CalendarRange className="h-5 w-5" />
                  </div>
                  <h3 className="text-xl font-bold text-white">
                    Horizonte de Saldos (3 e 6 meses)
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-slate-400">
                  Visualize o saldo projetado dia a dia em Reais legíveis (ex: R$ 5.630) cruzando o
                  saldo real atual, suas receitas previstas e todas as contas a vencer.
                </p>
              </article>

              {/* PILAR 2 — PAGAMENTOS E ENTRADAS EM 1 TOQUE */}
              <article className="group rounded-2xl border border-[#164654] bg-[#171F26] p-6 transition-colors hover:border-[#06777F]">
                <PillarMediaFrame
                  media={LANDING_MEDIA.payments}
                  fallback={
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2">
                        <span className="font-medium text-white">Salário Principal</span>
                        <span className="font-bold text-emerald-300">+R$ 6.800,00 · Recebido</span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg border border-[#06777F]/50 bg-[#0A262E] px-3 py-2">
                        <span className="font-medium text-white">Aluguel · vence hoje</span>
                        <span className="rounded-full bg-[#DAF043] px-2.5 py-0.5 text-[11px] font-bold text-[#0A262E]">
                          Quitar 1 toque
                        </span>
                      </div>
                    </div>
                  }
                />
                <div className="mb-2 flex items-center gap-2.5">
                  <div className="rounded-lg bg-[#0A262E] p-2 text-[#DAF043] border border-[#164654]">
                    <Wallet className="h-5 w-5" />
                  </div>
                  <h3 className="text-xl font-bold text-white">
                    Pagamentos e Entradas em 1 Toque
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-slate-400">
                  Atrasadas, vencendo no mês e entradas previstas organizadas por prioridade — com
                  opção de dispensar uma cobrança pontualmente só no mês, sem apagar futuras.
                </p>
              </article>

              {/* PILAR 3 — GESTÃO COMPARTILHADA AUDITÁVEL */}
              <article className="group rounded-2xl border border-[#164654] bg-[#171F26] p-6 transition-colors hover:border-[#06777F]">
                <PillarMediaFrame
                  media={LANDING_MEDIA.shared}
                  fallback={
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between rounded-lg border border-[#164654] bg-[#171F26] px-3 py-2">
                        <span className="flex items-center gap-2 text-slate-200">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#DAF043] text-[10px] font-extrabold text-[#0A262E]">
                            AN
                          </span>
                          Ana quitou Internet Fibra
                        </span>
                        <span className="font-semibold text-white">R$ 149,90</span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg border border-[#164654] bg-[#171F26] px-3 py-2">
                        <span className="flex items-center gap-2 text-slate-200">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-purple-500 text-[10px] font-bold text-white">
                            CA
                          </span>
                          Carlos ajustou Saldo Real
                        </span>
                        <span className="font-semibold text-emerald-300">Auditado</span>
                      </div>
                    </div>
                  }
                />
                <div className="mb-2 flex items-center gap-2.5">
                  <div className="rounded-lg bg-[#0A262E] p-2 text-[#DAF043] border border-[#164654]">
                    <Users className="h-5 w-5" />
                  </div>
                  <h3 className="text-xl font-bold text-white">
                    Gestão Compartilhada Auditável
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-slate-400">
                  Convide participantes para o mesmo espaço e saiba exatamente quem quitou cada
                  despesa, quem recebeu cada entrada, quem ajustou o saldo e quem confirmou a virada
                  do mês.
                </p>
              </article>

              {/* PILAR 4 — RELATÓRIOS CONSULTIVOS + PROSPER IA */}
              <article className="group rounded-2xl border border-[#164654] bg-[#171F26] p-6 transition-colors hover:border-[#06777F]">
                <PillarMediaFrame
                  media={LANDING_MEDIA.reports}
                  fallback={
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between rounded-lg border border-[#164654] bg-[#0A262E] px-3 py-2">
                        <span className="flex items-center gap-2 font-semibold text-white">
                          <FileText className="h-4 w-4 text-[#DAF043]" />
                          Relatório PDF Consultivo
                        </span>
                        <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                          Renda: 57,2% comprometida
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg border border-[#164654] bg-[#171F26] px-3 py-2 text-slate-300">
                        <span>Atendimento imediato</span>
                        <span className="font-semibold text-[#DAF043]">Prosper IA · 24/7</span>
                      </div>
                    </div>
                  }
                />
                <div className="mb-2 flex items-center gap-2.5">
                  <div className="rounded-lg bg-[#0A262E] p-2 text-[#DAF043] border border-[#164654]">
                    <BarChart3 className="h-5 w-5" />
                  </div>
                  <h3 className="text-xl font-bold text-white">
                    Relatórios Consultivos + Prosper IA
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-slate-400">
                  Gere PDFs executivos com Raio-X do comprometimento da renda e origem das receitas,
                  exporte para planilha CSV e conte com a Prosper IA e nossa equipe técnica sempre
                  que precisar.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* SEÇÃO 5 — PLANOS TRANSPARENTES */}
        <section id="planos" className="border-t border-[#164654]/80 py-16 sm:py-24">
          <div className="container mx-auto max-w-5xl px-4">
            <div className="mx-auto mb-10 max-w-2xl text-center">
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#DAF043]">
                Investimento transparente
              </p>
              <h2 className="mb-3 text-2xl font-extrabold text-white sm:text-4xl">
                Comece hoje com 7 dias de acesso Premium
              </h2>
              <p className="text-sm text-slate-400 sm:text-base">
                Escolha a tranquilidade de controlar seu dinheiro gastando menos de R$ 0,25 por dia.
              </p>
            </div>

            {/* ALTERNADOR DE CICLO */}
            <div className="mb-10 flex justify-center">
              <div
                role="tablist"
                aria-label="Escolher ciclo do plano Premium"
                className="inline-flex flex-wrap items-center justify-center gap-1 rounded-2xl border border-[#164654] bg-[#171F26] p-1.5"
              >
                {(['ANNUAL', 'SEMIANNUAL', 'MONTHLY'] as const).map((cycleKey) => {
                  const cycle = PRICING_CYCLES[cycleKey];
                  const isActive = selectedCycle === cycleKey;
                  return (
                    <button
                      key={cycle.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedCycle(cycle.id)}
                      className={cn(
                        'flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all sm:text-sm',
                        isActive
                          ? 'bg-[#DAF043] text-[#0A262E] shadow-sm'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white',
                      )}
                    >
                      <span>{cycle.label}</span>
                      {cycle.discountBadge && (
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[10px] font-extrabold',
                            isActive
                              ? 'bg-[#0A262E] text-[#DAF043]'
                              : 'bg-[#06777F]/30 text-[#DAF043]',
                          )}
                        >
                          {cycle.discountBadge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* GRID COMPARATIVO DE PLANOS (Premium primeiro para refletir troca de ciclo no mobile) */}
            <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
              {/* PLANO PREMIUM */}
              <div className="relative flex flex-col justify-between rounded-2xl border-2 border-[#DAF043]/70 bg-[#0A262E] p-6 shadow-[0_24px_70px_rgba(6,119,127,0.3)] sm:p-8">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DAF043] px-3 py-1 text-[11px] font-extrabold tracking-wide text-[#0A262E]">
                    <Crown className="h-3.5 w-3.5" />
                    {activeCycle.topBadge}
                  </span>

                  <h3 className="mt-4 text-2xl font-extrabold text-white">
                    PROSPERAKS <span className="text-[#DAF043]">Premium</span>
                  </h3>

                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-4xl font-extrabold text-[#DAF043]">
                      {activeCycle.monthlyEquivalent}
                    </span>
                    <span className="text-sm text-slate-300">/ mês</span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-300">
                    {activeCycle.billingNote}
                  </p>

                  <div className="mt-4 rounded-xl border border-[#DAF043]/30 bg-[#DAF043]/15 px-3.5 py-2.5 text-xs font-bold text-[#DAF043]">
                    Inclui 7 dias de acesso Premium ao criar sua conta
                  </div>

                  <ul className="mt-6 space-y-3 border-t border-[#164654] pt-6">
                    {PREMIUM_FEATURES.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5 text-sm text-white">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#DAF043]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 space-y-3">
                  <Link to="/register" className="block">
                    <Button className="group flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#DAF043] text-sm font-extrabold text-[#0A262E] shadow-lg transition-all hover:brightness-95 sm:text-base">
                      Começar meus 7 dias Premium
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </Button>
                  </Link>
                  <p className="text-center text-[11px] leading-relaxed text-slate-300">
                    Pix instantâneo ou Cartão (Mercado Pago PCI-DSS) · Garantia de reembolso integral
                    em até 7 dias (CDC).
                  </p>
                </div>
              </div>

              {/* PLANO GRATUITO */}
              <div className="flex flex-col justify-between rounded-2xl border border-[#164654] bg-[#171F26] p-6 sm:p-8">
                <div>
                  <span className="inline-block rounded-full border border-[#164654] bg-[#11161A] px-3 py-1 text-xs font-semibold text-slate-300">
                    Para começar a se organizar
                  </span>
                  <h3 className="mt-4 text-2xl font-extrabold text-white">Plano Gratuito</h3>
                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-4xl font-extrabold text-white">R$ 0</span>
                    <span className="text-sm text-slate-400">/ para sempre</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-400">
                    Controle essencial do mês atual e próximo, com preservação total dos seus
                    lançamentos.
                  </p>

                  <ul className="mt-6 space-y-3 border-t border-[#164654] pt-6">
                    {FREE_FEATURES.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5 text-sm text-slate-300">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#06777F]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link to="/register" className="mt-8 block">
                  <Button
                    variant="outline"
                    className="h-12 w-full rounded-full border-[#164654] bg-[#11161A] text-sm font-bold text-white hover:border-[#06777F] hover:bg-[#0A262E]"
                  >
                    Criar conta gratuita
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SEÇÃO 6 — DÚVIDAS FREQUENTES */}
        <section
          id="duvidas"
          className="border-t border-[#164654]/80 bg-[#0A262E]/30 py-16 sm:py-24"
        >
          <div className="container mx-auto max-w-3xl px-4">
            <div className="mb-10 text-center">
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#DAF043]">
                Transparência total
              </p>
              <h2 className="text-2xl font-extrabold text-white sm:text-4xl">
                Dúvidas frequentes
              </h2>
            </div>

            <div className="space-y-3">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={item.question}
                    className="overflow-hidden rounded-2xl border border-[#164654] bg-[#171F26]"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-white transition-colors hover:bg-white/5 sm:text-base"
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        className={cn(
                          'h-5 w-5 shrink-0 text-[#DAF043] transition-transform duration-200',
                          isOpen && 'rotate-180',
                        )}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-[#164654]/70 px-5 py-4 text-sm leading-relaxed text-slate-300">
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SEÇÃO 7 — CTA FINAL */}
        <section className="relative overflow-hidden border-t border-[#164654]/80 py-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0A262E]/40 to-[#11161A]"
          />
          <div className="relative z-10 container mx-auto max-w-3xl px-4 text-center">
            <p className="mb-3 text-xs font-bold uppercase tracking-widest text-[#DAF043]">
              Organize hoje. Prospere sempre!
            </p>
            <h2 className="mb-4 text-3xl font-extrabold text-white sm:text-4xl">
              Menos de R$ 0,25 por dia para ter paz financeira o ano inteiro.
            </h2>
            <p className="mx-auto mb-8 max-w-xl text-base text-slate-300">
              Crie sua conta agora, experimente 7 dias de acesso Premium e descubra exatamente para
              onde vai o seu dinheiro e quanto vai sobrar.
            </p>
            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/register" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  className="h-12 w-full rounded-full bg-[#DAF043] px-9 text-base font-extrabold text-[#0A262E] shadow-lg hover:brightness-95 sm:h-14 sm:w-auto"
                >
                  Criar conta e ativar 7 dias Premium
                </Button>
              </Link>
              <Link to="/login" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  variant="outline"
                  className="h-12 w-full rounded-full border-[#164654] bg-[#171F26] px-8 text-base font-semibold text-white hover:bg-[#0A262E] sm:h-14 sm:w-auto"
                >
                  Entrar na minha conta
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER INSTITUCIONAL */}
      <footer className="border-t border-[#164654] bg-[#0A262E] py-10">
        <div className="container mx-auto flex flex-col items-center justify-between gap-6 px-4 md:flex-row">
          <div className="flex items-center justify-center md:justify-start">
            <img
              src="/logo-by-aksurim-dark.png"
              alt="PROSPERAKS by Aksurim Software"
              className="h-11 sm:h-12 w-auto object-contain"
            />
          </div>

          <div className="space-y-1.5 text-center text-sm text-slate-300 md:text-right">
            <div>
              &copy; 2024 - {new Date().getFullYear()}{' '}
              <a
                href="https://aksurim.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-white transition-colors hover:text-[#DAF043]"
              >
                Aksurim Software
              </a>
              . Todos os direitos reservados.
            </div>
            <div className="text-xs text-slate-400">
              <Link to="/termos" className="transition-colors hover:text-white">
                Termos de Uso
              </Link>
              {' · '}
              <Link to="/privacidade" className="transition-colors hover:text-white">
                Privacidade (LGPD)
              </Link>
              {' · '}
              <Link to="/reembolso" className="transition-colors hover:text-white">
                Cancelamento e Reembolso
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* ATENDIMENTO INTELIGENTE PROSPER IA NA FRONTPAGE */}
      <IaKsurimWidget isPublic />
    </div>
  );
}
