import { useEffect, useState } from 'react';
import { ExternalLink, Home, TicketPercent, Zap } from 'lucide-react';
import { cn } from '@/lib/cn';

export type AdBannerType = 'leaderboard' | 'rectangle';

interface AnimatedAdBannerProps {
  type?: AdBannerType;
  className?: string;
  label?: string;
}

const IAB_DIMENSIONS: Record<AdBannerType, { width: number; height: number }> = {
  leaderboard: { width: 320, height: 100 },
  rectangle: { width: 300, height: 250 },
};

/**
 * Links perpétuos oficiais do Programa de Afiliados Shopee Brasil (com Sub_ID rastreado).
 * Exibidos exclusivamente para contas no Plano Gratuito (ocultos em Trial e Premium).
 */
export const SHOPEE_AFFILIATE_LINKS = {
  coupons: 'https://s.shopee.com.br/4LLrck85Vp',
  flashDeals: 'https://s.shopee.com.br/5qAfPWslna',
  homeAppliances: 'https://s.shopee.com.br/4VfHoHiZy7',
} as const;

/* ============================================================================
 * LEADERBOARD CREATIVES (320x100) - Large Mobile Banner
 * Usado na aba Pagamentos (somente Plano Gratuito)
 * ============================================================================ */

function LeaderboardShopeeCoupons() {
  return (
    <a
      href={SHOPEE_AFFILIATE_LINKS.coupons}
      target="_blank"
      rel="noopener noreferrer sponsored"
      className="group relative flex h-full w-full items-center justify-between gap-2.5 overflow-hidden bg-gradient-to-r from-[#0A262E] via-[#12262E] to-[#2B1713] px-3.5 pt-3 pb-2 text-left transition-opacity hover:opacity-95"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EE4D2D]/20 ring-1 ring-[#EE4D2D]/50">
          <TicketPercent className="h-6 w-6 text-[#FF6B4A]" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-[12px] font-extrabold leading-tight text-white">
            Cupons &amp; Frete Grátis
          </p>
          <p className="mt-0.5 line-clamp-2 text-[10px] font-medium leading-snug text-slate-300">
            Economize nas compras do mês na Shopee
          </p>
        </div>
      </div>

      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EE4D2D] px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-md transition-transform group-hover:scale-105">
        Resgatar
        <ExternalLink className="h-3 w-3" />
      </span>
    </a>
  );
}

function LeaderboardShopeeFlash() {
  return (
    <a
      href={SHOPEE_AFFILIATE_LINKS.flashDeals}
      target="_blank"
      rel="noopener noreferrer sponsored"
      className="group relative flex h-full w-full items-center justify-between gap-2.5 overflow-hidden bg-gradient-to-r from-[#11161A] via-[#1B1A16] to-[#2B1713] px-3.5 pt-3 pb-2 text-left transition-opacity hover:opacity-95"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#DAF043]/15 ring-1 ring-[#DAF043]/50">
          <Zap className="h-6 w-6 text-[#DAF043]" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-[12px] font-extrabold leading-tight text-white">
            Ofertas Relâmpago Hoje
          </p>
          <p className="mt-0.5 line-clamp-2 text-[10px] font-medium leading-snug text-slate-300">
            Descontos por tempo limitado na Shopee
          </p>
        </div>
      </div>

      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#DAF043] px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wide text-[#0A262E] shadow-md transition-transform group-hover:scale-105">
        Ver Agora
        <ExternalLink className="h-3 w-3" />
      </span>
    </a>
  );
}

/* ============================================================================
 * RECTANGLE CREATIVES (300x250) - Medium Rectangle
 * Usado na aba Resumo (somente Plano Gratuito)
 * ============================================================================ */

function RectangleShopeeFlash() {
  return (
    <a
      href={SHOPEE_AFFILIATE_LINKS.flashDeals}
      target="_blank"
      rel="noopener noreferrer sponsored"
      className="group relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0A262E] via-[#131E24] to-[#2E1611] p-5 text-left"
    >
      <div className="mt-3 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EE4D2D]/20 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#FF7A59] ring-1 ring-[#EE4D2D]/40">
          <Zap className="h-3.5 w-3.5" />
          Shopee Hoje
        </span>
        <span className="text-[10px] font-bold text-[#DAF043]">Tempo limitado</span>
      </div>

      <div className="my-auto py-2">
        <h3 className="text-[19px] font-extrabold leading-tight tracking-tight text-white">
          Ofertas Relâmpago para economizar no mês
        </h3>
        <p className="mt-2 text-[12px] leading-relaxed text-slate-300">
          Confira os descontos ativos hoje e aproveite cupons de frete grátis antes de fechar o carrinho.
        </p>
      </div>

      <span className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#EE4D2D] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-lg transition-colors group-hover:bg-[#d94122]">
        Ver Ofertas na Shopee
        <ExternalLink className="h-3.5 w-3.5" />
      </span>
    </a>
  );
}

function RectangleShopeeHome() {
  return (
    <a
      href={SHOPEE_AFFILIATE_LINKS.homeAppliances}
      target="_blank"
      rel="noopener noreferrer sponsored"
      className="group relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0B222A] via-[#0F2A33] to-[#1A2418] p-5 text-left"
    >
      <div className="mt-3 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DAF043]/15 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#DAF043] ring-1 ring-[#DAF043]/40">
          <Home className="h-3.5 w-3.5" />
          Casa &amp; Eletro
        </span>
        <span className="text-[10px] font-bold text-slate-300">Parceiro Shopee</span>
      </div>

      <div className="my-auto py-2">
        <h3 className="text-[19px] font-extrabold leading-tight tracking-tight text-white">
          Itens para casa e cozinha com preço baixo
        </h3>
        <p className="mt-2 text-[12px] leading-relaxed text-slate-300">
          Compare valores em eletrodomésticos e utilidades para organizar a casa gastando menos.
        </p>
      </div>

      <span className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#DAF043] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#0A262E] shadow-lg transition-colors group-hover:bg-[#cde336]">
        Conferir Seleção
        <ExternalLink className="h-3.5 w-3.5" />
      </span>
    </a>
  );
}

export function AnimatedAdBanner({
  type = 'leaderboard',
  className,
  label,
}: AnimatedAdBannerProps): JSX.Element {
  const { width, height } = IAB_DIMENSIONS[type];
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsTransitioning(true);
      setCurrentIndex((prev) => prev + 1);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (currentIndex === 2) {
      const timeout = setTimeout(() => {
        setIsTransitioning(false);
        setCurrentIndex(0);
      }, 700);
      return () => clearTimeout(timeout);
    }
  }, [currentIndex]);

  return (
    <div
      role="complementary"
      aria-label={label ?? `Anúncio patrocinado (${width}x${height})`}
      className={cn(
        'relative mx-auto overflow-hidden rounded-xl border border-[#164654] shadow-2xl bg-[#0A262E]',
        className
      )}
      style={{ width: `${width}px`, height: `${height}px` }}
    >
      <div className="relative h-full w-full">
        {type === 'leaderboard' ? (
          <div
            className={cn(
              'flex h-full w-full',
              isTransitioning ? 'transition-transform duration-700 ease-in-out' : ''
            )}
            style={{ transform: `translateX(-${currentIndex * 100}%)` }}
          >
            <div className="h-full w-full shrink-0"><LeaderboardShopeeCoupons /></div>
            <div className="h-full w-full shrink-0"><LeaderboardShopeeFlash /></div>
            <div className="h-full w-full shrink-0"><LeaderboardShopeeCoupons /></div>
          </div>
        ) : (
          <div
            className={cn(
              'flex h-full w-full',
              isTransitioning ? 'transition-transform duration-700 ease-in-out' : ''
            )}
            style={{ transform: `translateX(-${currentIndex * 100}%)` }}
          >
            <div className="h-full w-full shrink-0"><RectangleShopeeFlash /></div>
            <div className="h-full w-full shrink-0"><RectangleShopeeHome /></div>
            <div className="h-full w-full shrink-0"><RectangleShopeeFlash /></div>
          </div>
        )}

        {/* Rótulo de patrocínio (compliance IAB & Shopee Afiliados) */}
        <div className="pointer-events-none absolute left-2 top-1.5 z-20 flex items-center gap-1 rounded bg-black/60 px-1.5 py-0.5 backdrop-blur-md">
          <span className="text-[7px] font-bold uppercase tracking-widest text-white/80">
            Publicidade
          </span>
        </div>
      </div>
    </div>
  );
}
