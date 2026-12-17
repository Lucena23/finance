import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarRange,
  CheckCircle2,
  Crown,
  Sparkles,
  Wallet,
} from 'lucide-react';

import { LANDING_MEDIA } from './landing-media';

const HORIZON_PREVIEW_ROWS = [
  { day: '05', dez: 'R$ 5.630', dezNeg: false, jan: 'R$ 4.910', janNeg: false, fev: 'R$ 6.120', fevNeg: false },
  { day: '15', dez: 'R$ 3.840', dezNeg: false, jan: 'R$ 2.180', janNeg: false, fev: 'R$ 3.450', fevNeg: false },
  { day: '25', dez: '-R$ 490', dezNeg: true, jan: 'R$ 1.120', janNeg: false, fev: 'R$ 2.090', fevNeg: false },
  { day: '30', dez: 'R$ 2.410', dezNeg: false, jan: 'R$ 1.850', janNeg: false, fev: 'R$ 2.940', fevNeg: false },
] as const;

/**
 * Vitrine visual do produto no Hero da FrontPage.
 * Prioriza mídia real da Etapa 5C (vídeo ou print) quando configurada em `LANDING_MEDIA.hero`;
 * caso contrário, renderiza um mockup realista de alta conversão em Dark-UI PROSPERAKS.
 */
export function HeroProductShowcase(): JSX.Element {
  const heroMedia = LANDING_MEDIA.hero;

  if (heroMedia.videoSrc) {
    return (
      <div className="relative mx-auto max-w-5xl">
        <div className="overflow-hidden rounded-2xl border border-[#164654] bg-[#171F26] shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
          <video
            src={heroMedia.videoSrc}
            poster={heroMedia.posterSrc ?? undefined}
            aria-label={heroMedia.alt}
            autoPlay
            loop
            muted
            playsInline
            className="w-full object-cover"
          />
        </div>
      </div>
    );
  }

  if (heroMedia.imageSrc) {
    return (
      <div className="relative mx-auto max-w-5xl">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1 rounded-[20px] bg-gradient-to-r from-[#06777F]/35 via-[#DAF043]/15 to-[#06777F]/35 blur-xl animate-prosperaks-ambient-glow"
        />
        <div className="relative overflow-hidden rounded-2xl border border-[#164654] bg-[#171F26] shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
          <img
            src={heroMedia.imageSrc}
            alt={heroMedia.alt}
            width={1280}
            height={720}
            loading="eager"
            decoding="async"
            className="aspect-video w-full object-cover animate-prosperaks-hero-drift"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="relative mx-auto max-w-5xl text-left">
      <div className="overflow-hidden rounded-2xl border border-[#164654] bg-[#171F26] shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
        {/* Barra superior do mockup do sistema */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#164654] bg-[#0A262E] px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src="/logo-white.png"
              alt="PROSPERAKS"
              className="h-5 w-auto object-contain sm:h-6"
            />
          </div>

          <div className="hidden items-center gap-1.5 text-xs font-medium md:flex">
            <span className="rounded-md bg-[#171F26] px-2.5 py-1 text-white border border-[#164654]">
              Resumo
            </span>
            <span className="rounded-md border border-[#06777F]/50 bg-[#06777F]/20 px-2.5 py-1 text-teal-200">
              Pagamentos
            </span>
            <span className="rounded-md px-2.5 py-1 text-slate-300">Lançamentos</span>
            <span className="rounded-md px-2.5 py-1 text-slate-300">Categorias</span>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
            <Crown className="h-3 w-3 text-amber-400" />
            Premium
          </span>
        </div>

        {/* Corpo da prévia executiva */}
        <div className="space-y-4 p-4 sm:p-6">
          {/* Linha de 3 KPIs compactos */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#164654] bg-[#11161A] p-3.5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Wallet className="h-3.5 w-3.5 text-[#DAF043]" />
                  Saldo Atual
                </span>
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                  Conferido
                </span>
              </div>
              <p className="mt-1.5 text-xl font-extrabold text-emerald-400 sm:text-2xl">
                R$ 8.031,20
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Previsto fim do mês: <strong className="text-slate-200">R$ 6.571,20</strong>
              </p>
            </div>

            <div className="rounded-xl border border-[#164654] bg-[#11161A] p-3.5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Entradas do Mês</span>
                <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-400" />
              </div>
              <p className="mt-1.5 text-xl font-extrabold text-white sm:text-2xl">
                R$ 12.200,00
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-300">
                Recebido: R$ 10.200,00 · A receber: R$ 2.000,00
              </p>
            </div>

            <div className="rounded-xl border border-[#164654] bg-[#11161A] p-3.5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Saídas do Mês</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-amber-400" />
              </div>
              <p className="mt-1.5 text-xl font-extrabold text-amber-300 sm:text-2xl">
                R$ 6.978,80
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Pago: R$ 3.518,80 · A pagar: R$ 3.460,00
              </p>
            </div>
          </div>

          {/* Bloco Horizonte de Saldos Diários */}
          <div className="rounded-xl border border-[#164654] bg-[#11161A] p-4">
            <div className="mb-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-[#06777F]/25 p-1.5 text-[#DAF043]">
                  <CalendarRange className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Horizonte de Saldos Diários (Prévia 3 meses)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Antecipe o dia exato em que o saldo aperta antes dos juros.
                  </p>
                </div>
              </div>

              <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                Alerta em 25/12 (-R$ 490)
              </span>
            </div>

            <div className="overflow-x-auto">
              <div className="grid min-w-[440px] grid-cols-4 gap-2 text-xs">
                <div className="rounded-lg bg-[#0A262E] px-3 py-2 font-bold text-slate-300">
                  Dia
                </div>
                <div className="rounded-lg bg-[#0A262E] px-3 py-2 text-center font-bold text-[#DAF043]">
                  DEZ/26
                </div>
                <div className="rounded-lg bg-[#0A262E] px-3 py-2 text-center font-bold text-white">
                  JAN/27
                </div>
                <div className="rounded-lg bg-[#0A262E] px-3 py-2 text-center font-bold text-white">
                  FEV/27
                </div>

                {HORIZON_PREVIEW_ROWS.map((row) => (
                  <div key={row.day} className="contents">
                    <div className="rounded-md border border-[#164654]/60 bg-[#171F26] px-3 py-1.5 font-semibold text-slate-300">
                      Dia {row.day}
                    </div>
                    <div
                      className={
                        row.dezNeg
                          ? 'rounded-md border border-rose-500/40 bg-rose-500/20 px-3 py-1.5 text-center font-bold text-rose-200'
                          : 'rounded-md border border-emerald-500/25 bg-emerald-500/15 px-3 py-1.5 text-center font-semibold text-emerald-300'
                      }
                    >
                      {row.dez}
                    </div>
                    <div className="rounded-md border border-emerald-500/25 bg-emerald-500/15 px-3 py-1.5 text-center font-semibold text-emerald-300">
                      {row.jan}
                    </div>
                    <div className="rounded-md border border-emerald-500/25 bg-emerald-500/15 px-3 py-1.5 text-center font-semibold text-emerald-300">
                      {row.fev}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Badge flutuante discreto de auditoria compartilhada (desktop) */}
      <div className="mt-3 hidden items-center justify-between rounded-xl border border-[#164654] bg-[#0A262E]/95 px-4 py-2.5 text-xs shadow-lg sm:flex">
        <span className="flex items-center gap-2 font-medium text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Maria quitou Energia Elétrica · R$ 189,90 (baixa sincronizada para todo o grupo)
        </span>
        <span className="flex items-center gap-1 font-semibold text-[#DAF043]">
          <Sparkles className="h-3.5 w-3.5" />
          Prosper IA ativa 24/7
        </span>
      </div>
    </div>
  );
}
