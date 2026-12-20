import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  AnimatedAdBanner,
  SHOPEE_AFFILIATE_LINKS,
} from '@/components/ads/AnimatedAdBanner';

describe('AnimatedAdBanner (Shopee Afiliados — Plano Gratuito)', () => {
  it('renderiza o leaderboard com dimensões IAB exatas 320x100', () => {
    render(<AnimatedAdBanner type="leaderboard" />);

    const banner = screen.getByRole('complementary');
    expect(banner).toHaveStyle({ width: '320px', height: '100px' });
  });

  it('renderiza o rectangle com dimensões IAB exatas 300x250', () => {
    render(<AnimatedAdBanner type="rectangle" />);

    const banner = screen.getByRole('complementary');
    expect(banner).toHaveStyle({ width: '300px', height: '250px' });
  });

  it('usa o leaderboard como formato padrão', () => {
    render(<AnimatedAdBanner />);

    const banner = screen.getByRole('complementary');
    expect(banner).toHaveStyle({ width: '320px', height: '100px' });
  });

  it('exibe o rótulo de patrocínio (compliance IAB)', () => {
    render(<AnimatedAdBanner type="leaderboard" />);

    expect(screen.getByText('Publicidade')).toBeInTheDocument();
  });

  it('expõe aria-label descritivo com as dimensões do formato', () => {
    render(<AnimatedAdBanner type="rectangle" />);

    expect(screen.getByRole('complementary')).toHaveAttribute(
      'aria-label',
      'Anúncio patrocinado (300x250)',
    );
  });

  it('renderiza links externos seguros da Shopee no leaderboard (target _blank + sponsored)', () => {
    render(<AnimatedAdBanner type="leaderboard" />);

    const links = screen.getAllByRole('link');
    const hrefs = links.map((el) => el.getAttribute('href'));
    expect(hrefs).toContain(SHOPEE_AFFILIATE_LINKS.coupons);
    expect(hrefs).toContain(SHOPEE_AFFILIATE_LINKS.flashDeals);

    for (const link of links) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer sponsored');
    }
  });

  it('renderiza links externos seguros da Shopee no rectangle (Ofertas Relâmpago e Casa & Eletro)', () => {
    render(<AnimatedAdBanner type="rectangle" />);

    const links = screen.getAllByRole('link');
    const hrefs = links.map((el) => el.getAttribute('href'));
    expect(hrefs).toContain(SHOPEE_AFFILIATE_LINKS.flashDeals);
    expect(hrefs).toContain(SHOPEE_AFFILIATE_LINKS.homeAppliances);

    for (const link of links) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer sponsored');
    }
  });
});
