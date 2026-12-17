/**
 * Registro centralizado dos slots de mídia da FrontPage (Etapa 5C).
 *
 * Quando os prints/vídeos reais forem gerados e salvos em
 * `frontend/public/images/landing/`, basta preencher os caminhos abaixo.
 * Enquanto estiverem `null`, a página exibe vitrines interativas em Dark-UI
 * nativa, garantindo carregamento instantâneo e zero requisições 404.
 */
export interface LandingMediaSlot {
  imageSrc?: string | null;
  videoSrc?: string | null;
  posterSrc?: string | null;
  alt: string;
}

export const LANDING_MEDIA: Record<
  'hero' | 'horizon' | 'payments' | 'shared' | 'reports',
  LandingMediaSlot
> = {
  hero: {
    imageSrc: '/images/landing/hero-showcase.webp',
    videoSrc: null,
    posterSrc: null,
    alt: 'Painel Visão Geral e Horizonte de Saldos do PROSPERAKS',
  },
  horizon: {
    imageSrc: '/images/landing/pillar-horizon.webp',
    videoSrc: null,
    posterSrc: null,
    alt: 'Horizonte de Saldos Diários para 3 e 6 meses',
  },
  payments: {
    imageSrc: '/images/landing/pillar-payments.webp',
    videoSrc: null,
    posterSrc: null,
    alt: 'Central de Pagamentos e Entradas em 1 toque',
  },
  shared: {
    imageSrc: '/images/landing/pillar-shared.webp',
    videoSrc: null,
    posterSrc: null,
    alt: 'Gestão financeira compartilhada com participantes',
  },
  reports: {
    imageSrc: '/images/landing/pillar-reports.webp',
    videoSrc: null,
    posterSrc: null,
    alt: 'Relatórios Consultivos em PDF e atendimento Prosper IA',
  },
};
