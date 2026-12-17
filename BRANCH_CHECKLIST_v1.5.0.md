# Checklist Vivo da Branch `feature/v1.5.0-receitas-ux-vendas`

> **Documento temporário de controle da branch.**  
> Manter atualizado a cada entrega e **excluir antes do merge final na `master`** (conforme combinado com Joannderson Lucena).

---

## 1. Base concluída na v1.5.0
- 🟩 **Etapa 0 — Isolamento & Banco Local:** Branch `feature/v1.5.0-receitas-ux-vendas` criada e MySQL Docker local (`localhost:3307`) sincronizado.
- 🟩 **Etapa 1 — Backend Receitas, Saldo Auditável, Virada de Mês e Horizonte:** Schema aditivo, módulos `/incomes`, `/income-items`, `/balance` e testes Jest.
- 🟩 **Etapa 2 — Navegação Limpa em 4 Abas & Dark Mode:** `Resumo | Pagamentos | Lançamentos | Categorias`, `MonthCarousel` compacto, zero anúncios em contas Premium/Trial.
- 🟩 **Etapa 3 — Telas Operacionais:** Categorias (`Saídas | Entradas`), Lançamentos unificados, Pagamentos com recebimento em 1 toque, ajuste de saldo auditável e Modal de Virada de Mês.
- 🟩 **Etapa 4 — Visão Geral Estilo Pierre & Horizonte de Saldos:** Novo `SummaryCards`, matriz `BalanceHorizonMatrix` (3 e 6 meses), evolução com `Entradas`, PDF 2x2 e CSV unificado.
- 🟩 **Kit de Identidade Digital PROSPERAKS:** Salvo em `docs/brand-kit/` na branch atual e aprovado para implantação antes da FrontPage (Etapa 5A).
- 🟩 **Massa Realista no Docker Local (`teste01`):** Conta `joanndersonlucena@hotmail.com` populada com Nov/2026–Jun/2027, Premium ativo no Docker e auditoria simulada.

---

## 2. Rodada de Correções Visuais e Melhorias (Inspeção Desktop)
- 🟩 **Service Worker congelando CSS em desenvolvimento:** Desabilitado registro e realizada limpeza automática de SW/caches `aksurim-*` em `import.meta.env.DEV`; `CACHE_VERSION` elevado para `v3` excluindo `/src/`, `/@vite/`, `/node_modules/`.
- 🟩 **Modal "Ajustar Saldo Real" (e "Virada de Mês") com corte/rolagem horizontal no PC:** Ajustado `DialogContent` para `sm:max-w-[500px] max-w-[calc(100vw-2rem)] overflow-x-hidden`, `<form className="min-w-0">` e `break-words` no histórico do último ajuste.
- 🟩 **Widget IA-ksurim fora do lugar e translúcido na LoginPage e AppShell:** Retirado `<IaKsurimWidget isPublic />` de dentro do `<main>` flex na `LoginPage.tsx` e corrigido cache de CSS pelo Service Worker.
- 🟩 **Campos de Data brancos no Modal "Emitir Relatório":** Aplicado `bg-background border-input text-foreground [color-scheme:dark]` nos inputs `report-start-date` e `report-end-date`.
- 🟩 **Espaçamento no card de Entradas e formulário `Nova Receita`:** Adicionado separador `·` em `MonthlyIncomeList` e empilhados `Valor` e `Categoria de Entrada` em coluna única no `IncomeForm.tsx`.
- 🟩 **Fix definitivo do Logout ("Sair do Sistema"):** Protegido `getReadyServiceWorker` em `pwa.ts` (verifica registration + timeout 800ms) e envolvido `logout()` no `AuthContext.tsx` em `try/finally` para limpar sessão imediatamente.
- 🟩 **Horizonte de Saldos Diários em Reais legíveis (`R$ X.XXX`):** Substituída notação `"k"` por `R$ 5.630` / `-R$ 2.690` no `BalanceHorizonMatrix.tsx`.
- 🟩 **[Ponto B Aprovado] Destaque sutil no menu `Pagamentos`:** Aplicado destaque ciano/esmeralda no `Header.tsx` (Desktop) e `BottomNav.tsx` (Mobile) sinalizando o centro de baixas e controle mensal.
- 🟩 **[Ponto A Aprovado] Dispensar apenas neste mês (`SKIPPED`) vs. Excluir lançamento completo:** Schema + migration aditiva + rotas `/skip` e `/restore` no backend (`PaymentItem` e `IncomeItem`), blindagem em gráficos/relatórios, `SkipOrDeleteModal` e subseção recolhível **"Dispensadas neste mês"** com badge vermelho **"Excluída neste mês"**, motivo, autor e botão **Restaurar**.

---

## 3. Inspeções Pendentes
- 🟩 **Inspeção Desktop concluída:** Telas operacionais, `Nova Receita`, `Horizonte de Saldos` em `R$`, logout e fluxo `Dispensar neste mês` validados no PC.
- 🟩 **Inspeção Mobile Android & Polimento Fino concluídos (`ada2b9c`):** Ordem dos cards de planos na FrontPage (Premium primeiro), alinhamento mobile do card Saldo Atual, faixa de alerta inline no Horizonte de Saldos, botão Voltar nativo (`<`) fechando 100% dos modais/drawers/chat (`useModalBackHandler`), pulso vivo na Prosper IA logada (`!isPublic`) e correção dos textos residuais PWA (`PROSPERAKS`).
- ⬜ **Validação Real em iPhone / iOS (Safari + PWA — dependente de aparelho de terceiros):** Testar em iPhone físico antes ou logo após a publicação: (1) instalação via Compartilhar → Adicionar à Tela de Início e fundo opaco do `apple-touch-icon`; (2) inputs de data/texto nos formulários (conferir se o Safari não aciona auto-zoom em fontes < 16px); (3) `safe-area` superior/notch e barra inferior no modo standalone; (4) Web Push no iOS 16.4+.

---

## 4. Próximas Entregas Obrigatórias antes do Merge
- 🟩 **Upgrade Consultivo dos Relatórios (PDF & CSV):**
  - Traduzido `SINGLE/INSTALLMENT/RECURRENT` para `Avulsa/Parcelada/Recorrente` no CSV e `Mensal`/`Única` na coluna Parcela.
  - Adicionado no PDF: Raio-X Consultivo do Período (comprometimento da renda %, perfil das saídas e saldo/ajustes com participante responsável), percentual nas barras de gastos, seção `Origem das Entradas por Categoria` e vocabulário padronizado (*"Participante"*).
- 🟩 **Etapa 5A — Implantação da Identidade Visual PROSPERAKS:**
  - Aplicados logos, favicon, ícones PWA, paleta Dark-UI (`#11161A` / `#171F26` / `#0A262E` / `#DAF043`), e-mails, PDFs, assistente **Prosper IA** e trial padrão de `7 dias Premium`.
- 🟩 **Documentação Principal, Catálogo da Prosper IA e SemVer `1.5.0`:**
  - Atualizados `docs/BLUEPRINT.md`, `docs/ARCHITECTURE.md`, `docs/REGRAS.md`, `docs/IA_KSURIM_CATALOGO_CONHECIMENTO.md`, `backend/src/support/deepseek.service.ts` (menus `Resumo`, `Pagamentos`, `Lançamentos`, `Categorias`, Receitas, Horizonte de Saldos, Dispensa pontual e PDF Consultivo), `README.md`, `CHANGELOG.md` e bump para `1.5.0`.
- 🟩 **Etapa 5B — Nova FrontPage Comercial PROSPERAKS (`LandingPage.tsx`):**
  - Página inicial focada 100% em vendas, conversão e desejo de adesão/assinatura (`7 dias de acesso Premium`, vitrine `HeroProductShowcase`, comparativo "Pode Comparar", 4 pilares com slots de mídia em `landing-media.ts`, alternador de planos, FAQ interativo, zero menção a cartão e zero menção a changelog).
- 🟩 **Etapa 5C — Kit Visual Comercial 16:9 a partir de Prints Reais:**
  - Todas as 5 artes comerciais 16:9 geradas, auditadas e conectadas em `frontend/public/images/landing/` (`hero-showcase.jpg`, `pillar-horizon.jpg`, `pillar-payments.jpg`, `pillar-shared.jpg`, `pillar-reports.jpg`) com anonimização completa (zero PII).
- 🟩 **Complemento Pós-5B — Registro da Nova FrontPage no `CHANGELOG.md`:**
  - Registrada a nova `LandingPage.tsx` e o kit visual 16:9 na entrada `1.5.0` do `CHANGELOG.md`.
- 🟩 **Etapa 5D — Mídia Comercial da FrontPage (Opção A Fechada) & Flow/Veo:**
  - Mantidas as **5 artes 16:9 em HD cristalino** na FrontPage com **micro-animação cinematográfica CSS/GPU** (`animate-prosperaks-hero-drift` / `animate-prosperaks-ambient-glow` com suporte a `prefers-reduced-motion`), preservando nitidez absoluta dos números e carregamento leve no mobile.
  - O **Google Flow (Veo)** (`docs/PROMPTS_VIDEOS_PROSPERAKS_FLOW.md`) fica reservado apenas para criativos lifestyle `9:16` opcionais (Reels/Shorts/WhatsApp).
- 🟩 **Open Graph, Twitter Card e Otimização LCP (`frontend/index.html` & `index.css`):**
  - Adicionadas metatags `og:*` e `twitter:*` com `hero-showcase.jpg` (revisar URL final do domínio na etapa do Cloudflare) e removido `@import` duplicado de fonte em `index.css`.
- 🟩 **Preparação Técnica Modelo 2 no Código (`prosperaks.com.br` Cloudflare Pages + `api.prosperaks.com.br` SuperDomínios):**
  - Criados `frontend/public/_headers` (6 Security Headers + CSP compatível com Mercado Pago + cache granular) e `frontend/public/_redirects` (SPA fallback 200), blindado `constants.ts` para `VITE_API_BASE_URL` / `VITE_API_URL`, atualizados fallbacks e CORS (`OPTIONS`) no backend (`main.ts`, `auth.service.ts`, `plan-payment.service.ts`, `.env.example`) e gerado o runbook `docs/DEPLOY_MODELO2_PROSPERAKS.md`.
- ⬜ **Auditoria de Produção (4 Testes Obrigatórios Pré/Pós-Deploy):**
  - **Google PageSpeed Insights** (`https://pagespeed.web.dev/`): Desempenho, Acessibilidade, Práticas Recomendadas e SEO (Mobile e Desktop) — rodar Lighthouse local antes do deploy e PageSpeed Insights após publicar.
  - **Security Headers (by Snyk)** (`https://securityheaders.com/`): Auditoria de `CSP`, `HSTS`, `X-Frame-Options`, `Permissions-Policy`, `Referrer-Policy` e `X-Content-Type-Options` via Cloudflare `_headers` buscando nota `A` / `A+`.
  - **Qualys SSL Labs** (`https://www.ssllabs.com/ssltest/`): Auditoria de certificado HTTPS e protocolo TLS 1.2/1.3 em `prosperaks.com.br` e `api.prosperaks.com.br`.
  - **LinkedIn Post Inspector** (`https://www.linkedin.com/post-inspector/`): Validação de Open Graph / card de preview ao compartilhar o link após publicação do domínio final.
- ⬜ **Fechamento, Execução no Painel (Cloudflare + SuperDomínios) e Deploy em Produção:**
  - Ordem fechada: **1) Pré-Auditoria Final (Testes/Lint/Builds + Lighthouse) → 2) Merge Autorizado na `master` & Remoção deste checklist → 3) Execução do Runbook `docs/DEPLOY_MODELO2_PROSPERAKS.md` + 4 Testes Online (+ Validação iPhone)**.

---

## 5. Backlog Oficial v1.6.0 (Pós-Lançamento v1.5.0)
- ⬜ **Radar de Atividade Real no Painel Aksurim:** Registrar `lastActiveAt` em `User`, exibir taxa real de retenção/ativos (7d / 30d) e filtrar clientes inativos com atalho de contato.
- ⬜ **Reengajamento Automático de Inativos (20–30 dias):** Rotina diária enviando mensagem motivadora via **E-mail PROSPERAKS + Web Push** (custo zero, controle anti-spam e respeito a opt-out/LGPD).
- ⬜ **Onboarding de Notificações Push no 1º Acesso / Boas-Vindas:** Integrar ativação guiada de Push em 1 toque ao fluxo inicial (Android no botão de instalação/boas-vindas; iPhone na 1ª abertura standalone) para evitar usuários sem alertas por desconhecimento.
- ⬜ **Integração de Anúncios da Shopee (Contas Gratuitas):** Definir escopo, formato e regras de exibição para monetização do plano Gratuito no momento da v1.6.0 (mantendo Premium 100% livre de anúncios).
- ⬜ **Distribuição Física e Campanhas de Divulgação:** Uso do kit de marketing (`docs/brand-kit/marketing/`, placa A5/A4 e QR Code oficial para `https://prosperaks.com.br`).
