📜 CHANGELOG.md
Histórico Oficial do Projeto — PROSPERAKS by Aksurim Software


## REGISTROS RECENTES

Data: 2026-12-20
Versão: 1.5.5
Tipo: ENHANCEMENT / MARKETING / ADS
Origem: Monetização do Plano Gratuito via Banners Comerciais Shopee Afiliados (WebP)
Descrição: Substituição dos banners estáticos institucionais nos espaços de publicidade exclusivos do Plano Gratuito (`Pagamentos` 320x100 e `Resumo` 300x250) por criativos comerciais vibrantes em WebP otimizado apontando para links perpétuos rastreados (`Sub_ID`) do Programa de Afiliados Shopee Brasil:
  - Artes Comerciais WebP @2x Retina (`109 KB` no total para os 4 arquivos): Cupons & Frete Grátis (`shopee-fila-cupons.webp`), Ofertas Relâmpago Tech (`shopee-fila-relampago.webp` e `shopee-resumo-relampago.webp`) e Casa & Eletro (`shopee-resumo-casa.webp`), com `loading="lazy"` e `decoding="async"` preservando o Lighthouse.
  - Compliance IAB & Shopee Afiliados (`AnimatedAdBanner.tsx` & `AnimatedAdBanner.test.tsx`): Links externos nativos com `target="_blank"` e `rel="noopener noreferrer sponsored"`, rótulo `Publicidade` preservado, exibição restrita exclusivamente a contas no Plano Gratuito (100% oculto em Trial e Premium) e cobertura ampliada para 7 testes unitários dedicados.
  - Atualização SemVer (`1.5.4` -> `1.5.5`) nos manifestos, lockfiles de workspaces, `APP_VERSION`, `CHANGELOG.md` e `README.md`.
Arquivos alterados:
  - frontend/src/components/ads/AnimatedAdBanner.tsx
  - frontend/src/components/ads/AnimatedAdBanner.test.tsx
  - frontend/public/images/ads/shopee-fila-cupons.webp
  - frontend/public/images/ads/shopee-fila-relampago.webp
  - frontend/public/images/ads/shopee-resumo-relampago.webp
  - frontend/public/images/ads/shopee-resumo-casa.webp
  - frontend/src/lib/constants.ts
  - package.json, package-lock.json, backend/package.json, frontend/package.json, frontend/package-lock.json
  - CHANGELOG.md, README.md
Responsável: Joannderson Lucena (Aksurim Software)

Data: 2026-12-18
Versão: 1.5.4
Tipo: ENHANCEMENT / UX / AI / LAUNCH
Origem: Ativação de Push em 1 Toque no Onboarding, Capacitação da Prosper IA (Saldo Inicial) e E-mail Personalizado de Lançamento PROSPERAKS
Descrição: Melhorias coordenadas para maximizar a adesão dos clientes na virada oficial para `prosperaks.com.br` e evitar dúvidas no primeiro acesso após a migração:
  - Web Push em 1 Toque (`AnnouncementModal.tsx` & `InstallPrompt.tsx`): Quando o dispositivo ainda não possui alertas Push ativados e a permissão não está bloqueada, o modal de novidades exibe em destaque **`Ativar alertas e entrar`** (pede permissão, registra o dispositivo e conclui o acesso em 1 toque) junto da opção discreta **`Agora não, só entrar`**; quem já possui Push ativo mantém **`Entendi, obrigado!`**. Aceitar a instalação do PWA também oferece ativação automática do Push. Coberto por `AnnouncementModal.test.tsx`.
  - Prosper IA capacitada sobre Saldo Negativo no Primeiro Acesso (`deepseek.service.ts` + `IA_KSURIM_CATALOGO_CONHECIMENTO.md`): Atualização do prompt base com a URL oficial `https://prosperaks.com.br` e orientação empática passo a passo para usuários migrados da v1.4 que visualizarem saldo negativo por ainda não terem Saldo Inicial (`[Resumo]` -> `[Ajustar Saldo]`) nem Entradas (`[Lançamentos]` -> `[+ Nova Receita]`) cadastradas.
  - Script pontual de e-mail personalizado (`backend/scripts/send-launch-email.mjs`): Script CLI seguro (`--dry-run`, `--test=<email>`, `--send-all`) em Dark-UI PROSPERAKS com saudação pelo primeiro nome, aviso explicativo de saldo inicial e guia para ativar alertas em 1 toque, sem criação de rotas ou rotinas extras no produto.
  - Atualização SemVer (`1.5.3` -> `1.5.4`) nos manifestos, `APP_VERSION`, `CHANGELOG.md` e `README.md`.
Arquivos alterados:
  - frontend/src/components/notification/AnnouncementModal.tsx
  - frontend/src/components/notification/AnnouncementModal.test.tsx
  - frontend/src/components/pwa/InstallPrompt.tsx
  - frontend/src/lib/constants.ts
  - backend/src/support/deepseek.service.ts
  - backend/scripts/send-launch-email.mjs
  - docs/IA_KSURIM_CATALOGO_CONHECIMENTO.md
  - package.json, package-lock.json, backend/package.json, frontend/package.json, frontend/package-lock.json
  - CHANGELOG.md, README.md
Responsável: Joannderson Lucena (Aksurim Software)

Data: 2026-12-18
Versão: 1.5.3
Tipo: HOTFIX / BUILD / CI
Origem: Isolamento de Typecheck de Produção no Build Frontend (Cloudflare Pages)
Descrição: Separação do `tsconfig` de build de produção para impedir que o `tsc` no pipeline de produção tente compilar arquivos exclusivos de testes unitários (`@testing-library/user-event` instalado apenas na raiz de testes):
  - Criação de `frontend/tsconfig.build.json` estendendo `frontend/tsconfig.json` (mantendo `strict: true` integral no código de produção) com exclusão exclusiva de `src/**/*.test.*`, `src/**/*.spec.*` e `src/test`.
  - Atualização do script `"build"` em `frontend/package.json` para `npm run build:sw && tsc -p tsconfig.build.json && vite build`.
  - Atualização SemVer (`1.5.2` -> `1.5.3`) nos manifestos (`package.json`, `package-lock.json`, `backend/package.json`, `frontend/package.json`, `frontend/package-lock.json`), constante `APP_VERSION` e documentação oficial (`CHANGELOG.md`, `README.md`).
Arquivos alterados:
  - frontend/tsconfig.build.json
  - frontend/package.json
  - frontend/package-lock.json
  - frontend/src/lib/constants.ts
  - package.json
  - package-lock.json
  - backend/package.json
  - CHANGELOG.md
  - README.md
Responsável: Joannderson Lucena (Aksurim Software)

Data: 2026-12-18
Versão: 1.5.2
Tipo: HOTFIX / BUILD / CI
Origem: Sincronização do Lockfile Raiz (npm workspaces) para Build no Cloudflare Pages
Descrição: Sincronização cirúrgica do `package-lock.json` na raiz do monorepo (workspaces `backend` e `frontend`) para eliminar falha `EUSAGE` (`Missing: aksurim-controle-backend@1.5.x / aksurim-controle-frontend@1.5.x`) durante `npm clean-install` no Cloudflare Pages:
  - Atualização dos nomes e links de workspaces (`financas-aksurim*` -> `aksurim-controle*`) e versões (`1.0.0` -> `1.5.2`) no `package-lock.json` da raiz.
  - Remoção de `@rollup/rollup-win32-x64-msvc` de `packages["frontend"].devDependencies` e marcação explícita `"optional": true` em `node_modules/@rollup/rollup-win32-x64-msvc` no `package-lock.json` raiz, preservando integralmente os binários opcionais Linux (`@rollup/rollup-linux-x64-gnu`).
  - Atualização SemVer (`1.5.1` -> `1.5.2`) nos manifestos (`package.json`, `backend/package.json`, `frontend/package.json`, `frontend/package-lock.json`), constante `APP_VERSION` e documentação oficial (`CHANGELOG.md`, `README.md`).
Arquivos alterados:
  - package-lock.json
  - package.json
  - backend/package.json
  - frontend/package.json
  - frontend/package-lock.json
  - frontend/src/lib/constants.ts
  - CHANGELOG.md
  - README.md
Responsável: Joannderson Lucena (Aksurim Software)

Data: 2026-12-18
Versão: 1.5.1
Tipo: HOTFIX / BUILD / CI
Origem: Compatibilidade Cross-Platform (Linux x64) do Build Frontend no Cloudflare Pages
Descrição: Correção cirúrgica para eliminar erro `EBADPLATFORM` (`Unsupported platform for @rollup/rollup-win32-x64-msvc`) durante `npm clean-install` em ambientes Linux x64 (Cloudflare Pages):
  - Remoção de `@rollup/rollup-win32-x64-msvc` de `devDependencies` em `frontend/package.json` e `packages[""].devDependencies` em `frontend/package-lock.json`.
  - Marcação explícita `"optional": true` em `node_modules/@rollup/rollup-win32-x64-msvc` no `frontend/package-lock.json`, preservando os binários opcionais de Linux (`@rollup/rollup-linux-x64-gnu`) e Windows para resolução automática pelo `vite/rollup`.
  - Atualização de versionamento SemVer (`1.5.0` -> `1.5.1`) nos manifestos (`package.json`, `backend/package.json`, `frontend/package.json`, `frontend/package-lock.json`), constante `APP_VERSION` e documentação oficial (`CHANGELOG.md`, `README.md`).
Arquivos alterados:
  - frontend/package.json
  - frontend/package-lock.json
  - frontend/src/lib/constants.ts
  - package.json
  - backend/package.json
  - CHANGELOG.md
  - README.md
Responsável: Joannderson Lucena (Aksurim Software)

Data: 2026-12-17
Versão: 1.5.0
Tipo: MAJOR ENHANCEMENT / BRAND / FINOPS / UX / SECURITY / PERFORMANCE
Origem: Identidade Visual PROSPERAKS, Módulo de Receitas, Horizonte de Saldos, Dispensa Pontual, Relatórios Consultivos, Modelo 2 e Blindagem de Cibersegurança
Descrição: Marco evolutivo v1.5.0 unindo rebrand oficial para **PROSPERAKS** (*by Aksurim Software* — "Organize hoje. Prospere sempre!") com reformulação completa da experiência de uso, previsibilidade financeira, relatórios consultivos, otimização extrema de performance e arquitetura pronta para produção no Modelo 2:
  - Identidade Visual PROSPERAKS: Nova paleta Dark-UI oficial (`#11161A` Obsidiana Petróleo, `#171F26` Grafite Petróleo, `#0A262E` Petróleo Profundo, `#164654` Petróleo Médio, `#06777F` Ciano Petróleo e `#DAF043` Limão Elétrico), novos logotipos, favicons, ícones PWA (incluindo Android maskable e badge monocromática), templates de e-mail, PDFs e assistente virtual renomeada para **Prosper IA** (com período padrão de experiência ajustado para **7 dias de acesso Premium**).
  - Módulo Completo de Receitas (Entradas), Saldo Auditável e Virada de Mês: Suporte nativo a categorias de entrada (`CategoryType`), lançamentos de receitas (`Income` / `IncomeItem`) avulsas, parceladas e recorrentes com recebimento em 1 toque, ajuste manual auditável de Saldo Real (`BalanceAdjustment` com autor e motivo) e Modal de Virada de Mês (`CARRY_OVER`, `ADJUST`, `RESET`).
  - Horizonte de Saldos Diários (3 e 6 meses) & Nova Navegação em 4 Abas: Reestruturação limpa para `Resumo | Pagamentos | Lançamentos | Categorias` com destaque visual em `Pagamentos`, matriz diária `BalanceHorizonMatrix` exibindo valores reais legíveis (`R$ X.XXX`), gráficos integrados com Entradas e remoção integral de anúncios em contas Premium e Trial.
  - Fluxo de Dispensa Pontual no Mês (`SKIPPED`): Lixeira nos cards de Pagamentos com escolha entre dispensar apenas a ocorrência do mês (preservando parcelas futuras/passadas e isolando de gráficos, horizonte e relatórios) ou excluir o lançamento completo, além de subseção recolhível **"Dispensadas neste mês"** com motivo, responsável e botão **Restaurar**.
  - Upgrade Consultivo dos Relatórios (PDF & CSV): PDF enriquecido com **Raio-X Consultivo do Período** (% de comprometimento da renda, perfil das saídas e histórico de saldo/ajustes), percentuais explícitos nas barras por categoria, nova seção **Origem das Entradas por Categoria** e vocabulário padronizado (*"Participante"*). CSV 100% humanizado em pt-BR (`Avulsa`/`Parcelada`/`Recorrente`, `Mensal`/`Única`).
  - Polimento Desktop & Mobile / UX Nativa PWA: Correção de cache do Service Worker em modo dev, logout resiliente com timeout, limpeza dos nomes PWA (`PROSPERAKS` em `service-worker.ts` e `InstallPrompt.tsx`), ordem dos planos Premium-first no mobile, alinhamento responsivo do card `Saldo Atual` e faixa de alerta do Horizonte, hook `useModalBackHandler` fazendo o botão Voltar (`<`) do celular fechar modais/drawers/chat sem sair da rota ou encerrar o PWA, e pulso vivo exclusivo da **Prosper IA** em sessões logadas.
  - Nova FrontPage Comercial PROSPERAKS (`LandingPage.tsx`), Kit Visual 16:9 & Performance Lighthouse: Página inicial focada em conversão (`HeroProductShowcase`, comparativo "Pode Comparar", 4 pilares ilustrados com artes `.webp` anonimizadas, planos com **7 dias de acesso Premium**, FAQ e metatags Open Graph / Twitter Card). Otimização completa com `robots.txt`, conversão `.webp` (~91%–99% de redução), *code-splitting* por rota (`React.lazy` — entrada principal `374,90 kB`), carregamento assíncrono de fontes e área de toque >= 24px, alcançando **Lighthouse Mobile `94/100/100/100`** e **Desktop `100/100/100/100`**.
  - Preparação Modelo 2 (Cloudflare Pages + `api.prosperaks.com.br`) & Blindagem de Cibersegurança: Arquivos `_headers` (6 Security Headers + CSP compatível com checkout Mercado Pago + cache granular) e `_redirects`, `API_BASE_URL` estrito para `VITE_API_BASE_URL`, `ThrottlerGuard` global + `@Throttle` em `/auth/*` + `trust proxy`, CORS restrito em produção, Webhook Mercado Pago HMAC *fail-closed* com teste unitário dedicado, `SMTP_FROM` configurável via `.env`, atualização segura de `follow-redirects` e auditoria completa em `deploy/SECURITY-AUDIT.md`.
Arquivos alterados principais:
  - docs/brand-kit/*, frontend/public/*, frontend/public/images/landing/*, frontend/public/_headers, frontend/public/_redirects, frontend/public/robots.txt, frontend/index.html, frontend/public/manifest.json, frontend/src/App.tsx, frontend/src/main.tsx, frontend/src/index.css, frontend/tailwind.config.ts
  - backend/prisma/schema.prisma, backend/prisma/migrations/20261130101500_add_incomes_and_balance/, backend/prisma/migrations/20261216084500_add_skipped_status/
  - backend/src/main.ts, backend/src/app.module.ts, backend/src/income/*, backend/src/balance/*, backend/src/dashboard/*, backend/src/payment-item/*, backend/src/reports/*, backend/src/support/*, backend/src/auth/*, backend/src/plan/*, backend/.env.example
  - frontend/src/pages/*, frontend/src/hooks/useModalBackHandler.ts, frontend/src/components/landing/*, frontend/src/components/balance/*, frontend/src/components/dashboard/*, frontend/src/components/income/*, frontend/src/components/payment/*, frontend/src/components/layout/*, frontend/src/components/support/*, frontend/src/components/ui/dialog.tsx, frontend/.env.example
  - deploy/SECURITY-AUDIT.md, package.json, backend/package.json, frontend/package.json, frontend/src/lib/constants.ts, README.md, CHANGELOG.md
Responsável: Joannderson Lucena (Aksurim Software)

Data: 2026-11-26
Versão: 1.4.1
Tipo: HOTFIX / UX / REPORTS
Origem: Unificação da Central de Relatórios e Suporte a Período em Planilha CSV
Descrição: Correção e modernização do fluxo de emissão de relatórios no Painel Gerencial. Unificação dos antigos botões duplicados ("Exportar Relatório PDF" e "CSV LGPD") em um único botão limpo e corporativo: "Emitir Relatório". O modal agora centraliza a seleção de período (data inicial e data final) e permite a escolha direta entre os formatos: Relatório PDF (Sintético ou Analítico) e Planilha (CSV) para Excel e Google Sheets. No backend e frontend, a rota de exportação CSV (`GET /api/v1/reports/csv`) passa a aceitar os parâmetros opcionais `startDate` e `endDate`, gerando a planilha exatamente para o intervalo filtrado pelo usuário.
Arquivos alterados:
  - backend/src/reports/reports.controller.ts
  - backend/src/reports/reports.service.ts
  - backend/src/support/deepseek.service.ts
  - frontend/src/components/dashboard/ReportModal.tsx
  - frontend/src/lib/api.ts
  - frontend/src/lib/constants.ts
  - docs/IA_KSURIM_CATALOGO_CONHECIMENTO.md
  - package.json
  - backend/package.json
  - frontend/package.json
  - README.md
  - CHANGELOG.md

Data: 2026-11-26
Versão: 1.4.0 (Refinamento & Calibração)
Tipo: ENHANCEMENT / UX / CALIBRATION
Origem: Calibração de Precisão da IA-ksurim, Anti-Alucinação de Rotas, Formatação Moderna e Vocabulário Corporativo
Descrição: Calibração fina do motor da IA-ksurim com eliminação completa de alucinações de rotas técnicas de desenvolvedor (sanitização defensiva de `/dashboard`, `/plans`, etc.), renderização de tabelas responsivas estilizadas para apresentação de planos comerciais no chat, destaque visual em badges com brilho (#DAF043) para botões e menus da interface, alinhamento estrito da navegação pública (Frontpage direciona exclusivamente para cadastro gratuito de 15 dias de Trial sem cartão, sem citar menus internos inexistentes), mapeamento rigoroso da gestão de planos (selo dourado e submenu [👑 Meu Plano] no perfil), centralização oficial de relatórios (PDF e CSV) no menu [Painel] e padronização corporativa do vocabulário de suporte ("nossa equipe técnica" e "nossos especialistas"), eliminando expressões amadoras.
Arquivos alterados:
  - backend/src/support/deepseek.service.ts
  - backend/src/support/support.service.ts
  - frontend/src/components/support/IaKsurimWidget.tsx
  - docs/IA_KSURIM_CATALOGO_CONHECIMENTO.md
  - docs/CHECKLIST_v1.4.0.md
  - CHANGELOG.md

Data: 2026-11-25
Versão: 1.4.0
Tipo: FEATURE / AI / ARCHITECTURE
Origem: IA-ksurim Suporte e Navegação, Atendimento Público na Frontpage e Desacoplamento dos Bots do Telegram
Descrição: Implementação da central inteligente de suporte impulsionada pela IA-ksurim (motor LLM DeepSeek) com avatar oficial 3D e guardrail inegociável de escopo estrito a suporte e navegação da plataforma, preservando o modelo da futura Consultoria Financeira com IA. Lançamento do suporte público na Landing Page e tela de Login para assistência imediata a novos visitantes e recuperação de acesso (erros de digitação de e-mail e redefinição de senha) com fechamento comercial elegante para teste gratuito de 15 dias e rate limit de segurança por IP. No frontend, criação do widget responsivo flutuante IaKsurimWidget, integrado à LandingPage, LoginPage, AppShell e remodelagem da tela de Ajuda & Suporte, com modelo de Unit Economics que oferece suporte em tempo real ilimitado para contas Premium e Trial de 15 dias e resposta nativa cordial de upsell (zero tokens consumidos) para contas Free. No backend, desacoplamento completo dos bots do Telegram em dois canais dedicados e independentes (Controle Aksurim Financeiro e Controle Aksurim Suporte), liberando totalmente a infraestrutura de orquestração da Workstation.
Arquivos alterados:
  - backend/src/support/deepseek.service.ts
  - backend/src/support/support.service.ts
  - backend/src/support/support.controller.ts
  - backend/src/support/support.module.ts
  - backend/src/support/dto/chat-message.dto.ts
  - backend/src/support/dto/public-support-form.dto.ts
  - backend/src/plan/plan-payment.service.ts
  - backend/src/common/route-regression.spec.ts
  - backend/src/support/support.service.spec.ts
  - backend/package.json
  - frontend/src/components/support/IaKsurimWidget.tsx
  - frontend/src/components/support/IaKsurimWidget.test.tsx
  - frontend/src/lib/api.ts
  - frontend/src/lib/constants.ts
  - frontend/src/pages/LandingPage.tsx
  - frontend/src/pages/LoginPage.tsx
  - frontend/src/pages/SupportPage.tsx
  - frontend/src/components/layout/AppShell.tsx
  - frontend/public/images/ia-ksurim-avatar.jpg
  - frontend/package.json
  - package.json
  - README.md
  - CHANGELOG.md
  - docs/IA_KSURIM_ARQUITETURA.md
  - docs/CHECKLIST_v1.4.0.md
Responsável: Joannderson Lucena (Aksurim Software)

Data: 2026-11-24
Versão: 1.3.2
Tipo: FEATURE / UX
Origem: Totais Somados nos Cabeçalhos da Fila e Carrossel Unificado de Meses no Painel Gerencial
Descrição: Inclusão da soma monetária total em tempo real nos cabeçalhos dos agrupamentos da Fila (`Em atraso`, `Mês atual`, `A vencer` e `Pagas neste Mês`), mantendo visíveis tanto a quantidade de registros quanto o valor total mesmo quando os blocos estão recolhidos, além de ampliar o limite da listagem de histórico para 500 itens no mês (frontend e validação `@Max(500)` no `QueryHistoryDto`). Substituição do antigo seletor de ano/meses no Painel Gerencial pelo mesmo componente `MonthCarousel` da Fila, com centralização imediata do mês atual na abertura da tela e cálculo seguro de período ancorado ao fuso `America/Sao_Paulo`. Sincronização da versão SemVer oficial para `v1.3.2` com referência dinâmica `APP_VERSION` na Central de Comunicados (`/admin`).
Arquivos alterados:
  - backend/src/payment-item/dto/query-history.dto.ts
  - frontend/src/components/payment/PaymentQueue.tsx
  - frontend/src/components/payment/PaymentHistory.tsx
  - frontend/src/components/payment/MonthCarousel.tsx
  - frontend/src/pages/QueuePage.tsx
  - frontend/src/pages/DashboardPage.tsx
  - frontend/src/pages/AdminPage.tsx
  - frontend/src/lib/constants.ts
  - frontend/package.json
  - backend/package.json
  - README.md
  - CHANGELOG.md
Responsável: Joannderson Lucena (Aksurim Software)

Data: 2026-11-12
Versão: 1.3.1
Tipo: FEATURE / ARCHITECTURE / HOTFIX
Origem: Central de Comunicados e Novidades, Auto-renovação Silenciosa de Push e Hotfix no Checkout de Cartão
Descrição: Implementação da Central Executiva de Comunicados e Novidades do Software em `/admin`, permitindo a redação, pré-visualização em tempo real e broadcast auditável de melhorias e notas de versão com disparo opcional de Web Push. No frontend, adicionado modal de novidades in-app exibido uma única vez ao usuário após cada atualização (`AnnouncementModal`), garantindo 100% de alcance em Desktop, Android e iOS. Implementada auto-renovação e ressincronização silenciosa de inscrições Web Push (`ensurePushSubscriptionSilent`) na hidratação de sessão e login, eliminando o problema de desativação percebida após deploys sem incomodar o cliente com novos pedidos de permissão. Adicionada preferência granular de notificações "Novidades e Melhorias do Software" ativa por padrão. No checkout transparente de cartão de crédito, corrigido o limite do `deviceSessionId` do Mercado Pago para até 4096 caracteres e aprimorada a análise antifraude com identificação de bandeira/banco emissor via BIN, alinhamento de titularidade e coleta de fingerprint de segurança.
Arquivos alterados:
  - backend/src/notification/announcement.service.ts
  - backend/src/notification/notification.controller.ts
  - backend/src/notification/notification.module.ts
  - backend/src/notification/dto/create-announcement.dto.ts
  - backend/src/notification/dto/update-preferences.dto.ts
  - backend/src/admin/admin.controller.ts
  - backend/src/admin/admin.module.ts
  - backend/src/plan/dto/create-checkout.dto.ts
  - backend/package.json
  - frontend/src/components/notification/AnnouncementModal.tsx
  - frontend/src/components/pwa/PushNotificationToggle.tsx
  - frontend/src/components/layout/AppShell.tsx
  - frontend/src/pages/AdminPage.tsx
  - frontend/src/contexts/AuthContext.tsx
  - frontend/src/hooks/usePushNotifications.ts
  - frontend/src/lib/api.ts
  - frontend/src/lib/pwa.ts
  - frontend/src/lib/constants.ts
  - frontend/package.json
  - README.md
  - CHANGELOG.md
  - docs/HOTFIX_CONTEXTO.md
Responsável: Joannderson Lucena (Aksurim Software)

Data: 2026-11-12
Versão: 1.3.0
Tipo: FEATURE / ARCHITECTURE / FINTECH
Origem: Checkout Transparente PCI-DSS Nativo Mercado Pago, Compliance CDC Art. 49 e Governança Financeira
Descrição: Lançamento do Checkout Transparente Nativo integrado sem redirecionamento com suporte a Pix Instantâneo (QR Code + Copia e Cola dinâmico e live polling de 4s) e Cartão de Crédito tokenizado no navegador seguindo os padrões PCI-DSS Nível 1. Criação das páginas institucionais de conformidade legal (/termos, /privacidade, /reembolso), autoatendimento do direito de arrependimento em até 7 dias corridos (CDC Art. 49) com estorno automatizado, módulo administrativo executivo em /admin para auditoria de transações financeiras e controle de estornos totais e parciais com revogação imediata de planos.
Arquivos alterados:
  - backend/src/plan/plan-payment.service.ts
  - backend/src/plan/plan.controller.ts
  - backend/src/plan/plan.module.ts
  - backend/src/admin/admin.controller.ts
  - backend/src/admin/admin.service.ts
  - frontend/src/pages/PlansPage.tsx
  - frontend/src/pages/AdminPage.tsx
  - frontend/src/pages/TermsPage.tsx
  - frontend/src/pages/PrivacyPage.tsx
  - frontend/src/pages/RefundPolicyPage.tsx
  - frontend/src/lib/api.ts
  - frontend/src/lib/constants.ts
  - README.md
  - CHANGELOG.md
Responsável: Joannderson Lucena (Aksurim Software)

Data: 2026-11-03
Versão: 1.2.8
Tipo: FEATURE / FINTECH
Origem: Quitação Parcial, Desconto, Juros/Multa, Reajuste Automático e Radar de Juros no Painel/Relatórios
Descrição: Implementação de quitação inteligente quando o valor pago difere do valor previsto (`PayDrawer` e `PaymentItemService`): suporte a pagamento parcial mantendo o saldo restante em aberto na fila (com recomposição automática do card único ao desfazer a quitação parcial), quitação integral com desconto/acordo, registro pontual de juros/multas sem alterar parcelas futuras e reajuste automático de valor para próximas parcelas e recorrências pendentes. Inclusão do Radar de Juros, Encargos & Economia e barras proporcionais por membro no Painel Gerencial (`DashboardService` e `SummaryCards`), selos visuais nos cards da Fila (`PaymentCard`) e Demonstrativo de Juros/Economia nos relatórios PDF e CSV (`ReportsService`).
Arquivos alterados:
  - backend/src/payment-item/dto/pay-item.dto.ts
  - backend/src/payment-item/payment-item.service.ts
  - backend/src/payment-item/payment-item.service.spec.ts
  - backend/src/dashboard/dashboard.service.ts
  - backend/src/reports/reports.service.ts
  - frontend/src/components/payment/PayDrawer.tsx
  - frontend/src/components/payment/PaymentCard.tsx
  - frontend/src/components/dashboard/SummaryCards.tsx
  - frontend/src/pages/QueuePage.tsx
  - frontend/src/lib/api.ts
  - frontend/src/lib/constants.ts
Responsável: Joannderson Lucena (Aksurim Software)

Data: 2026-11-03
Versão: 1.2.7
Tipo: FEATURE / UX
Origem: Acordeões Recolhíveis na Fila e em Despesas, Busca Rápida, Criação de Despesa na Fila e Criação Inline de Categoria
Descrição: Transformação dos cabeçalhos da Fila (`🔴 Em atraso`, `🔵 Mês atual` e `🟢 Pagas neste Mês`) em acordeões recolhíveis/expansíveis com indicador visual de seta (`ChevronDown`) e contagem permanente. Reestruturação da tela de Despesas (`ExpensesPage`) com campo de busca rápida por texto e agrupamento em 3 seções recolhíveis com contadores (`Recorrentes`, `Parceladas` e `Avulsas`). Inclusão do botão `+ Nova Despesa` diretamente na tela principal da Fila (`QueuePage`) abrindo o formulário em modal sem sair da tela, e adição de criação inline de categoria em modal sobreposto dentro do `<ExpenseForm />` com auto-seleção imediata da categoria recém-criada.
Arquivos alterados:
  - frontend/src/components/payment/PaymentQueue.tsx
  - frontend/src/components/payment/PaymentHistory.tsx
  - frontend/src/pages/QueuePage.tsx
  - frontend/src/pages/ExpensesPage.tsx
  - frontend/src/components/expense/ExpenseForm.tsx
  - frontend/src/lib/constants.ts
  - README.md
  - CHANGELOG.md
Responsável: Joannderson Lucena (Aksurim Software)

Data: 2026-11-03
Versão: 1.2.6
Tipo: FIX / UX
Origem: Listagem Completa de Despesas, Edição/Encerramento de Recorrência, Contador em Pagas no Mês e Exibição do Nome da Família
Descrição: Ampliação do limite padrão de listagem na tela de Despesas (`limit: 500`) para evitar que famílias com mais de 20 despesas deixem de visualizar suas despesas mais antigas na aba de gestão. Adicionada rolagem suave automática ao topo ao acionar a edição de uma despesa, remoção imediata do card na listagem após exclusão e limpeza integral de parcelas `PENDING` ao encerrar uma recorrência (`cancelRecurrence`). Inclusão do badge contador de registros no cabeçalho "🟢 Pagas neste Mês" na tela de Fila (`PaymentHistory`) e exibição do nome da Família/Grupo cadastrado (`familyName`) no menu do perfil (`Header`) e na seção de Membros em Configurações (`SettingsPage`).
Arquivos alterados:
  - backend/src/expense/expense.service.ts
  - backend/src/plan/plan.service.ts
  - backend/src/auth/auth.service.ts
  - frontend/src/hooks/useExpenses.ts
  - frontend/src/pages/ExpensesPage.tsx
  - frontend/src/pages/QueuePage.tsx
  - frontend/src/components/payment/PaymentHistory.tsx
  - frontend/src/components/layout/Header.tsx
  - frontend/src/pages/SettingsPage.tsx
  - frontend/src/lib/api.ts
  - frontend/src/lib/constants.ts
  - README.md
  - CHANGELOG.md
Responsável: Joannderson Lucena (Aksurim Software)

Data: 2026-10-26
Versão: 1.2.5
Tipo: FIX / FEATURE
Origem: Motor de Notificações Inteligentes (Tom Consultivo, Mensagens Combinadas, Cadência de Atraso e Modo Teste Isolado)
Descrição: Evolução do motor de Web Push Notifications (`NotificationPriorityService`) para adotar linguagem consultiva focada na proteção do orçamento familiar e prevenção de juros, com suporte a mensagens combinadas quando o workspace possui compromissos vencendo hoje e em atraso simultaneamente (singular/plural dinâmico). Implementada cadência inteligente para alertas exclusivamente em atraso (1º dia, 3º dia e a cada 7 dias subsequentes, evitando fadiga de alerta) e suporte a filtro de execução isolada por `ONLY_USER_EMAIL` no Cron Job para validação em produção sem impactar os demais clientes.
Arquivos alterados:
  - backend/src/notification/notification-priority.service.ts
  - frontend/src/lib/constants.ts
  - README.md
  - CHANGELOG.md
Responsável: Joannderson Lucena (Aksurim Software)

Data: 2026-10-26
Versão: 1.2.4
Tipo: FIX / CHORE
Origem: Exclusão Inteligente de Despesas, Histórico de Pagas, Relatórios PDF (UTC/Filtro) e Governança SemVer
Descrição: Implementação da exclusão inteligente de despesas (hard delete automático quando a despesa não possui nenhuma parcela paga; preservação com soft delete e limpeza de parcelas pendentes quando já existem pagamentos quitados). Preservação de parcelas efetivamente quitadas (`PAID`) na listagem "Pagas neste Mês" da Fila (`PaymentItemService.getHistory`), nos indicadores do Painel (`DashboardService`) e nos Relatórios PDF/CSV mesmo após a exclusão da despesa mãe, além de correção de fuso horário UTC na exibição de datas de vencimento nos relatórios PDF. Exibição da versão semântica oficial (`v1.2.4`) no rodapé da página de Configurações e documentação da governança SemVer no `README.md`.
Arquivos alterados:
  - backend/src/expense/expense.service.ts
  - backend/src/payment-item/payment-item.service.ts
  - backend/src/dashboard/dashboard.service.ts
  - backend/src/reports/reports.service.ts
  - frontend/src/lib/constants.ts
  - frontend/src/pages/SettingsPage.tsx
  - README.md
  - CHANGELOG.md
Responsável: Joannderson Lucena (Aksurim Software)

Data: 2026-09-20
Versão: 1.0.0
Tipo: FEATURE / REFACTOR
Origem: Design System (Dark Theme) e Módulo de Usuários
Descrição: Refatoração completa do Design System da aplicação para um Dark Theme nativo e premium (fundo Slate 950 com acentos no verde Aksurim #D9F924). Inclusão do logo oficial da Aksurim Software na Navbar superior e nas configurações de PWA (ícones e favicon). Implementação back-to-front do módulo de membros (CRUD de usuários), permitindo a adição de novos familiares na mesma conta. A interface de configurações foi modernizada com um menu suspenso (dropdown) no avatar do usuário para Logout. As cores da Fila de Pagamentos foram reajustadas para vermelho (atraso) e azul (mês atual) para melhorar o contraste no tema escuro.
Arquivos alterados:
  - frontend/src/index.css
  - frontend/tailwind.config.ts
  - frontend/src/components/layout/Header.tsx
  - frontend/src/pages/SettingsPage.tsx
  - frontend/index.html
  - backend/src/user/user.module.ts
  - backend/src/user/user.controller.ts
  - backend/src/user/user.service.ts
Responsável: Joannderson Lucena (Aksurim Software)

Data: 2026-09-18
Versão: 0.8.0
Tipo: CHORE
Origem: Auditoria Final de Segurança e Publicação
Descrição: Auditoria final de segurança e conformidade do repositório para publicação pública. Foi verificado que o diretório `/docs/` e os arquivos `.env` não estão versionados (apenas `.env.example` é rastreado), que os headers de segurança HTTP estão ativos via `deploy/.htaccess`, que não há uso do tipo `any` no código (TypeScript `strict: true` e `noImplicitAny: true` em backend e frontend), e que as convenções de nomenclatura (kebab-case para arquivos, PascalCase para classes, snake_case para tabelas) estão conformes. A suíte de testes foi executada integralmente com sucesso (45 testes unitários + 4 e2e no backend, 11 no frontend) e ambos os builds de produção (backend e frontend) compilam sem erros. O relatório consolidado da auditoria foi registrado em `deploy/SECURITY-AUDIT.md`.
Arquivos alterados:
  - deploy/SECURITY-AUDIT.md
  - CHANGELOG.md
Responsável: Joannderson Lucena (Aksurim Software)

Data: 2026-09-18
Versão: 0.7.0
Tipo: CHORE
Origem: Deploy e Documentação Pública — Pipeline de Build, Apache e Cron Job
Descrição: Consolidação da camada de deploy e da documentação pública do projeto. O script `deploy/build.sh` executa o pipeline unificado (prisma generate/migrate, build do backend e do frontend e sincronização dos assets estáticos para o diretório público do Apache), falhando imediatamente em qualquer erro (`set -euo pipefail`). O arquivo `deploy/.htaccess` habilita compressão DEFLATE, cache de assets estáticos, headers de segurança HTTP (X-Content-Type-Options, X-Frame-Options, X-XSS-Protection, Referrer-Policy, Permissions-Policy) e o fallback SPA para `index.html`. A configuração do Cron Job do cPanel (schedule `0 5 * * *`, timezone America/Sao_Paulo) foi documentada em `deploy/cron/README.md`, incluindo validação manual e a hierarquia de prioridade do motor de notificações. O README público foi revisado para remover qualquer menção a processos internos.
Arquivos alterados:
  - deploy/build.sh
  - deploy/.htaccess
  - deploy/cron/notification-cron.sh
  - deploy/cron/README.md
  - README.md
Responsável: Joannderson Lucena (Aksurim Software)

Data: 2026-09-18
Versão: 0.6.0
Tipo: TEST
Origem: Suíte de Testes — Unitários, Isolamento Multi-Tenant e Fluxo Crítico e2e
Descrição: Configuração e ampliação da suíte de testes do projeto. No backend, o Jest foi configurado com cobertura habilitada e testes unitários cobrindo a geração de PaymentItems (SINGLE, INSTALLMENT com soma exata e resíduo na última parcela, e RECURRENT com edição restrita a lançamentos futuros), a ordenação da fila por urgência (atraso → mês atual → futuros) e o motor de prioridade de notificações (P1/P2/P3/Silêncio, com no máximo 1 push por workspace). Foram adicionados testes de isolamento multi-tenant garantindo que o acesso cross-workspace retorna 404/vazio e nunca dados alheios, além de um teste e2e do fluxo crítico (cadastro → login → criar despesa → quitar parcela → verificar histórico). No frontend, o Vitest foi configurado com cobertura e testes dos utilitários (`formatCurrency`, `getInitials`).
Arquivos alterados:
  - backend/src/expense/expense.service.spec.ts
  - backend/src/common/multi-tenant-isolation.spec.ts
  - backend/test/critical-flow.e2e-spec.ts
  - backend/test/jest-e2e.json
  - backend/package.json
  - frontend/src/lib/utils.spec.ts
  - frontend/src/test/setup.ts
  - frontend/package.json
Responsável: Joannderson Lucena (Aksurim Software)

Data: 2026-09-18
Versão: 0.5.0
Tipo: FEATURE
Origem: PWA — Manifesto, Service Worker, Instalação e Web Push
Descrição: Implementação completa do suporte a PWA. O `manifest.json` declara name, short_name, start_url, display standalone, theme_color, background_color e ícones em 192x192 e 512x512. O Service Worker realiza o cache de shell para funcionamento offline básico, invalida o cache a cada nova versão e escuta o evento `push` para exibir notificações. O fluxo de instalação na tela inicial é apresentado via prompt dedicado, e o registro de subscription de Web Push solicita permissão ao usuário e envia os dados para o endpoint `/notifications/subscribe`, com tratamento explícito do caso de permissão negada.
Arquivos alterados:
  - frontend/public/manifest.json
  - frontend/public/service-worker.js
  - frontend/public/icons/icon-192x192.png
  - frontend/public/icons/icon-512x512.png
  - frontend/src/service-worker.ts
  - frontend/src/lib/pwa.ts
  - frontend/src/components/pwa/InstallPrompt.tsx
  - frontend/src/components/pwa/PushNotificationToggle.tsx
Responsável: Joannderson Lucena (Aksurim Software)

Data: 2026-09-18
Versão: 0.4.0
Tipo: FEATURE
Origem: Frontend — Fundação, Autenticação, Fila, Despesas, Categorias e Dashboard
Descrição: Implementação da aplicação frontend em React 18 + Vite 5 + Tailwind CSS 3, mobile-first. Inclui o cliente HTTP tipado com injeção de Bearer token e os utilitários `formatCurrency` (conversão de centavos inteiros para R$ X.XXX,XX) e `getInitials` (geração de iniciais conforme a regra de nomes). Foram entregues o AuthContext com persistência de token e proteção de rotas, as páginas de Login e Registro (com coleta de familyName e ownerCpf), o AppShell com Header e BottomNav responsivos, a Fila de Pagamentos com agrupamento visual por urgência (atraso em vermelho, mês atual em laranja, futuros em azul) e a gaveta modal de quitação com valor editável, data e observação. Também foram implementados o formulário e a listagem de despesas nos três tipos (SINGLE, INSTALLMENT, RECURRENT), o CRUD de categorias com seletor de cor e ícone Lucide, os badges coloridos de auditoria por membro com filtro rápido, e o painel gerencial com cards de resumo, gráfico de rosca por categoria e gráfico de barras de evolução mensal (Recharts).
Arquivos alterados:
  - frontend/src/main.tsx
  - frontend/src/App.tsx
  - frontend/src/lib/api.ts
  - frontend/src/lib/utils.ts
  - frontend/src/lib/constants.ts
  - frontend/src/lib/validators.ts
  - frontend/src/contexts/AuthContext.tsx
  - frontend/src/hooks/useAuth.ts
  - frontend/src/hooks/usePaymentQueue.ts
  - frontend/src/hooks/useDashboard.ts
  - frontend/src/components/layout/AppShell.tsx
  - frontend/src/components/layout/Header.tsx
  - frontend/src/components/layout/BottomNav.tsx
  - frontend/src/components/payment/PaymentQueue.tsx
  - frontend/src/components/payment/PaymentCard.tsx
  - frontend/src/components/payment/PayDrawer.tsx
  - frontend/src/components/expense/ExpenseForm.tsx
  - frontend/src/components/expense/ExpenseCard.tsx
  - frontend/src/components/category/CategoryForm.tsx
  - frontend/src/components/member/MemberBadge.tsx
  - frontend/src/components/member/MemberFilter.tsx
  - frontend/src/components/dashboard/SummaryCards.tsx
  - frontend/src/components/dashboard/CategoryDonut.tsx
  - frontend/src/components/dashboard/MonthlyBars.tsx
  - frontend/src/pages/LoginPage.tsx
  - frontend/src/pages/RegisterPage.tsx
  - frontend/src/pages/QueuePage.tsx
  - frontend/src/pages/DashboardPage.tsx
  - frontend/src/pages/ExpensesPage.tsx
  - frontend/src/pages/CategoriesPage.tsx
  - frontend/src/pages/SettingsPage.tsx
Responsável: Joannderson Lucena (Aksurim Software)


## HISTÓRICO COMPLETO

Data: 2026-09-18
Versão: 0.3.0
Tipo: FEATURE
Origem: Motor de Web Push Notifications — Prioridade P1/P2/P3/Silêncio e Cron Job (RN-10 / §8.6)
Descrição: Implementação do motor de notificações push com hierarquia de prioridade e do Cron Job diário de disparo. Para cada workspace familiar o motor avalia as pendências na ordem P1 (contas em atraso) > P2 (vencendo hoje) > P3 (próximos 5 dias) > Silêncio, disparando no máximo 1 notificação por workspace por execução, com as mensagens oficiais definidas em REGRAS §8.6. O push é enviado a todas as subscriptions de todos os membros do workspace, com remoção automática de subscriptions expiradas (HTTP 404/410). O Cron Job executa diariamente às 05:00 BRT (timezone America/Sao_Paulo) via `node dist/notification-cron.js`, iterando todas as FamilyAccounts e registrando o resultado de disparo por workspace. Chaves VAPID lidas exclusivamente do .env.
Arquivos alterados:
  - backend/src/notification/notification-priority.service.ts
  - backend/src/notification/notification.cron.ts
  - backend/src/notification/notification-cron.module.ts
  - backend/src/notification-cron.ts
  - backend/src/notification/notification.module.ts
  - backend/src/app.module.ts
  - backend/package.json
Responsável: Joannderson Lucena (Aksurim Software)

Data: 2026-09-17
Versão: 0.2.0
Tipo: FEATURE
Origem: Módulo Expense — CRUD, Soft Delete e Geração de PaymentItems (RN-05 / RN-11)
Descrição: Implementação do módulo de despesas com CRUD completo, soft delete (deletedAt) e restauração, e o motor de geração automática de PaymentItems por tipo de despesa. Para despesas SINGLE é gerado exatamente 1 PaymentItem (installmentNumber=1, totalInstallments=1, expectedAmount=totalAmount, status PENDING). O motor também contempla INSTALLMENT (aritmética inteira com resíduo na última parcela) e RECURRENT (projeção mensal), além da edição de valor base recorrente restrita a lançamentos futuros e da ação de encerrar recorrência. Todos os valores monetários são inteiros em centavos (Int). O escopo familiar é derivado exclusivamente do token JWT.
Arquivos alterados:
  - backend/src/expense/expense.module.ts
  - backend/src/expense/expense.controller.ts
  - backend/src/expense/expense.service.ts
  - backend/src/expense/dto/create-expense.dto.ts
  - backend/src/expense/dto/update-expense.dto.ts
  - backend/src/expense/dto/query-expenses.dto.ts
  - backend/src/app.module.ts
Responsável: Joannderson Lucena (Aksurim Software)

Data: 2026-09-17
Versão: 0.1.0
Tipo: FEATURE
Origem: Módulo FamilyAccount — Vínculo por CPF (RN-02)
Descrição: Implementação do módulo de gestão do workspace familiar com vínculo obrigatório por CPF do titular. Inclui validação de CPF (algoritmo oficial dos dígitos verificadores), armazenamento mascarado (XXX.XXX.XXX-XX), exibição parcial no frontend (***.***.XXX-XX) e rejeição de CPF duplicado com HTTP 409. O escopo familiar é derivado exclusivamente do token JWT, nunca de parâmetros de requisição.
Arquivos alterados:
  - backend/src/family-account/family-account.module.ts
  - backend/src/family-account/family-account.controller.ts
  - backend/src/family-account/family-account.service.ts
  - backend/src/family-account/dto/create-family-account.dto.ts
  - backend/src/family-account/dto/update-family-account.dto.ts
  - backend/src/common/utils/cpf.util.ts
  - backend/src/common/validators/is-cpf.validator.ts
  - backend/src/app.module.ts
Responsável: Joannderson Lucena (Aksurim Software)
