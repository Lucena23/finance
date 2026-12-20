import { useEffect, useState } from 'react';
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

interface BannerSlideProps {
  href: string;
  imageSrc: string;
  alt: string;
  width: number;
  height: number;
}

function ShopeeBannerSlide({ href, imageSrc, alt, width, height }: BannerSlideProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer sponsored"
      aria-label={alt}
      className="group relative block h-full w-full overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DAF043]"
    >
      <img
        src={imageSrc}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
      />
    </a>
  );
}

const LEADERBOARD_SLIDES: ReadonlyArray<BannerSlideProps> = [
  {
    href: SHOPEE_AFFILIATE_LINKS.coupons,
    imageSrc: '/images/ads/shopee-fila-cupons.webp',
    alt: 'Shopee Frete Grátis — Resgate cupons de desconto hoje',
    width: 320,
    height: 100,
  },
  {
    href: SHOPEE_AFFILIATE_LINKS.flashDeals,
    imageSrc: '/images/ads/shopee-fila-relampago.webp',
    alt: 'Ofertas Relâmpago Shopee — Eletrônicos até 60% OFF hoje',
    width: 320,
    height: 100,
  },
];

const RECTANGLE_SLIDES: ReadonlyArray<BannerSlideProps> = [
  {
    href: SHOPEE_AFFILIATE_LINKS.flashDeals,
    imageSrc: '/images/ads/shopee-resumo-relampago.webp',
    alt: 'Ofertas Relâmpago Shopee — Smartwatches, fones e gadgets em promoção até 60% OFF',
    width: 300,
    height: 250,
  },
  {
    href: SHOPEE_AFFILIATE_LINKS.homeAppliances,
    imageSrc: '/images/ads/shopee-resumo-casa.webp',
    alt: 'Shopee Casa e Cozinha — AirFryers, cafeteiras e eletros com desconto',
    width: 300,
    height: 250,
  },
];

export function AnimatedAdBanner({
  type = 'leaderboard',
  className,
  label,
}: AnimatedAdBannerProps): JSX.Element {
  const { width, height } = IAB_DIMENSIONS[type];
  const slides = type === 'leaderboard' ? LEADERBOARD_SLIDES : RECTANGLE_SLIDES;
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
    if (currentIndex === slides.length) {
      const timeout = setTimeout(() => {
        setIsTransitioning(false);
        setCurrentIndex(0);
      }, 700);
      return () => clearTimeout(timeout);
    }
  }, [currentIndex, slides.length]);

  return (
    <div
      role="complementary"
      aria-label={label ?? `Anúncio patrocinado (${width}x${height})`}
      className={cn(
        'relative mx-auto overflow-hidden rounded-xl border border-white/10 shadow-2xl bg-[#11161A]',
        className
      )}
      style={{ width: `${width}px`, height: `${height}px` }}
    >
      <div className="relative h-full w-full">
        <div
          className={cn(
            'flex h-full w-full',
            isTransitioning ? 'transition-transform duration-700 ease-in-out' : ''
          )}
          style={{ transform: `translateX(-${currentIndex * 100}%)` }}
        >
          {slides.map((slide, idx) => (
            <div key={`${type}-${idx}`} className="h-full w-full shrink-0">
              <ShopeeBannerSlide {...slide} />
            </div>
          ))}
          <div className="h-full w-full shrink-0">
            <ShopeeBannerSlide {...slides[0]} />
          </div>
        </div>

        {/* Rótulo de patrocínio (compliance IAB & Shopee Afiliados) */}
        <div className="pointer-events-none absolute left-2 top-1.5 z-20 flex items-center gap-1 rounded bg-black/65 px-1.5 py-0.5 backdrop-blur-md">
          <span className="text-[7px] font-bold uppercase tracking-widest text-white/90">
            Publicidade
          </span>
        </div>
      </div>
    </div>
  );
}
