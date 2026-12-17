<div align="center">
  <img src="./frontend/public/logo-dark.png" alt="PROSPERAKS by Aksurim Software" width="360" />
  <h1>PROSPERAKS</h1>
  <p><b>Organize hoje. Prospere sempre! — Plataforma SaaS & PWA de Gestão Financeira Individual e Compartilhada (by Aksurim Software)</b></p>

  <p>
    <img src="https://img.shields.io/badge/Release-v1.5.0%20PROSPERAKS-0A262E?style=for-the-badge" alt="Version 1.5.0" />
    <img src="https://img.shields.io/badge/Lighthouse%20Desktop-100%2F100%2F100%2F100-DAF043?style=for-the-badge&labelColor=0A262E" alt="Lighthouse Desktop 100" />
    <img src="https://img.shields.io/badge/Lighthouse%20Mobile-94%20Perf%20%7C%20100%20A11y%2FBP%2FSEO-06777F?style=for-the-badge" alt="Lighthouse Mobile" />
    <img src="https://img.shields.io/badge/Tests-204%20Passing-10B981?style=for-the-badge" alt="204 Automated Tests Passing" />
    <img src="https://img.shields.io/badge/Payments-PCI--DSS%20Tokenized-0EA5E9?style=for-the-badge" alt="PCI-DSS Tokenized" />
    <img src="https://img.shields.io/badge/Security-OWASP%20Hardened-FB4629?style=for-the-badge" alt="OWASP Hardened" />
    <img src="https://img.shields.io/badge/LGPD%20%26%20CDC-Compliant-10B981?style=for-the-badge" alt="LGPD & CDC Compliant" />
  </p>
</div>

<br/>

<div align="center">
  <img src="./frontend/public/images/landing/hero-showcase.webp" alt="Painel Visão Geral e Central de Pagamentos do PROSPERAKS" width="900" />
  <p><sub><b>Visão Geral (Desktop) & Central de Pagamentos (Mobile-First)</b> — Dark-UI Nativa PROSPERAKS</sub></p>
</div>

---

## 🚀 VISÃO EXECUTIVA E POSICIONAMENTO DE MERCADO

O **PROSPERAKS** (*by Aksurim Software*) é uma plataforma SaaS e aplicativo web progressivo (**PWA**) desenvolvido sob arquitetura **Mobile-First** e **Dark-UI Nativa** (`#11161A` Obsidiana Petróleo, `#171F26` Grafite Petróleo, `#0A262E` Petróleo Profundo, `#06777F` Ciano Petróleo e `#DAF043` Limão Elétrico).

Projetado e mantido pela **Aksurim Software**, resolve a desorganização de planilhas manuais, o esquecimento de boletos e a falta de previsibilidade de caixa em qualquer rotina **individual ou compartilhada**:

- 🏠 **Famílias e Casais:** Visibilidade transparente das entradas, saídas, saldo atual e previsão real até o fim do mês.
- 🎓 **Repúblicas Estudantis e Colegas de Apartamento:** Divisão clara por participante com histórico auditável de quem quitou, recebeu, dispensou ou ajustou o saldo.
- 🎉 **Comissões, Viagens e Projetos em Grupo:** Centralização de compromissos com permissões colaborativas e prestação de contas em PDF em 1 clique.
- 💼 **Autônomos e Uso Individual:** **Horizonte de Saldos Diários (3 e 6 meses)** para enxergar com antecedência o dia exato em que a conta pode ficar negativa antes de pagar juros.

---

## ✨ OS 4 PILARES DO PRODUTO (v1.5.0)

<div align="center">
  <table>
    <tr>
      <td align="center" width="50%">
        <img src="./frontend/public/images/landing/pillar-horizon.webp" alt="Horizonte de Saldos Diários para 3 e 6 meses" width="420" />
        <br/><b>1. Horizonte de Saldos Diários (3 e 6 meses)</b>
        <br/><sub>Matriz diária em Reais (<code>R$ X.XXX</code>) cruzando saldo real, receitas previstas e contas a vencer, com alerta imediato do menor saldo e primeira data negativa.</sub>
      </td>
      <td align="center" width="50%">
        <img src="./frontend/public/images/landing/pillar-payments.webp" alt="Central de Pagamentos e Entradas em 1 toque" width="420" />
        <br/><b>2. Pagamentos e Entradas em 1 Toque</b>
        <br/><sub>Baixas instantâneas, quitação parcial, desconto, juros/reajuste e dispensa pontual (<code>SKIPPED</code>) apenas no mês sem apagar parcelas futuras.</sub>
      </td>
    </tr>
    <tr>
      <td align="center" width="50%">
        <img src="./frontend/public/images/landing/pillar-shared.webp" alt="Gestão Financeira Compartilhada Auditável" width="420" />
        <br/><b>3. Gestão Compartilhada Auditável</b>
        <br/><sub>Espaço único para múltiplos participantes com registro de quem quitou cada despesa, recebeu cada receita, ajustou o saldo ou confirmou a virada de mês.</sub>
      </td>
      <td align="center" width="50%">
        <img src="./frontend/public/images/landing/pillar-reports.webp" alt="Relatórios Consultivos PDF e Prosper IA" width="420" />
        <br/><b>4. Relatórios Consultivos + Prosper IA 24/7</b>
        <br/><sub>PDF Executivo com Raio-X de comprometimento da renda (<code>%</code>) e origem das receitas, CSV humanizado em pt-BR e atendimento imediato via <b>Prosper IA</b>.</sub>
      </td>
    </tr>
  </table>
</div>

### Topografia Limpa em 4 Abas + Experiência Nativa Mobile
1. **`Resumo` (`/dashboard`):** Cards de *Saldo Atual*, *Previsto Fim do Mês*, *Entradas do Mês*, *Saídas do Mês*, *Radar de Juros & Economia*, *Divisão por Participante*, gráficos por categoria/evolução, **Horizonte de Saldos Diários** e emissão unificada de relatórios (`Emitir Relatório`).
2. **`Pagamentos` (`/queue`):** Centro operacional mensal destacado em ciano/esmeralda com carrossel compacto de meses (`MonthCarousel`), recebimento de entradas em 1 toque, contas agrupadas por urgência, subseção recolhível **"Dispensadas neste mês"** com motivo/autor e **Modal de Virada de Mês** (`CARRY_OVER`, `ADJUST` ou `RESET`).
3. **`Lançamentos` (`/expenses`):** Gestão unificada de **Saídas** e **Entradas** nos modos Avulso, Parcelado (aritmética exata sem perda de centavos) e Recorrente.
4. **`Categorias` (`/categories`):** Categorias personalizadas separadas por **Saídas** e **Entradas** com ícone e cor dedicados.
5. **UX Nativa de Aplicativo (PWA Android & iOS):** Suporte a `safe-area`, instalação guiada na tela inicial, Web Push VAPID e hook dedicado de navegação (`useModalBackHandler`) para que o botão **Voltar (`<`)** do celular feche modais, gavetas e o chat sem sair da tela ou encerrar o app.

---

## 👑 MONETIZAÇÃO: SAAS FREEMIUM + CHECKOUT TRANSPARENTE PCI-DSS

O **PROSPERAKS** oferece plano gratuito funcional permanente e assinatura **👑 Premium** acessível (**menos de R$ 0,25 por dia** no ciclo anual):

- **Degustação Completa no Onboarding:** Toda nova conta inicia com **7 dias de acesso Premium** para explorar todos os recursos sem restrições e **sem anúncios**.
- **Checkout Transparente Nativo (*Zero-Redirect UX*):** Pagamento integrado na própria interface via **Pix Instantâneo** (QR Code dinâmico e Copia e Cola com confirmação por webhook e polling) e **Cartão de Crédito** com tokenização criptográfica **PCI-DSS Nível 1** via Mercado Pago.
- **Ciclos Flexíveis:** **Mensal (`R$ 12,95`)**, **Semestral (`R$ 62,90` — até 2x)** e **Anual (`R$ 89,90` — até 3x, economia de 42%)**.
- **Direito ao Arrependimento Automatizado (Art. 49 CDC):** Garantia de reembolso integral em até 7 dias corridos diretamente pela plataforma.
- **Zero Perda de Histórico:** Mesmo no plano gratuito, lançamentos passados, futuros e parcelados nunca são apagados.

| Recurso / Módulo | Plano Gratuito | 👑 Plano Premium |
| :--- | :--- | :--- |
| **Experiência Inicial** | Plano gratuito permanente | **7 dias de acesso Premium ao criar sua conta** |
| **Ambiente Livre de Anúncios** | Banners discretos de parceiros | **Zero anúncios (100% limpo no Trial e Premium)** |
| **Meses Liberados (`Pagamentos` e `Resumo`)** | Mês atual + próximo mês | **Todos os meses passados e futuros ilimitados** |
| **Horizonte de Saldos Diários (3 e 6 meses)** | Exclusivo 👑 Premium | **Projeção diária completa em Reais** |
| **Categorias Personalizadas** | Até **5 de Saída** e **3 de Entrada** | **Categorias ilimitadas** |
| **Participantes Compartilhados** | Convidados em modo **Somente Leitura** | **Colaboração completa** (quitar, receber, ajustar saldo e dispensar com auditoria) |
| **Relatórios PDF Consultivos (Sintético e Analítico)** | Exclusivo 👑 Premium | **Raio-X de Renda %, Perfil das Saídas e Origem das Receitas** |
| **Planilha CSV Humanizada (LGPD)** | **Liberado gratuitamente para o Titular** | **Liberado para Titular e Participantes** |
| **Atendimento & Suporte** | Formulário formal para nossa equipe técnica | **Prosper IA 24/7 + escalada prioritária para nossos especialistas** |

---

## ⚡ ARQUITETURA DE PRODUÇÃO & PERFORMANCE (LIGHTHOUSE VERIFICADO)

O sistema adota topologia desacoplada **Modelo 2** orientada à máxima velocidade de conversão, disponibilidade e segurança de borda:

- **Frontend (Edge CDN):** SPA + PWA distribuído globalmente via **Cloudflare Pages** (`prosperaks.com.br`), com *code-splitting* por rota (`React.lazy` — chunk inicial de entrada de `374,90 kB` / `120,36 kB` gzip), imagens comerciais em **`.webp`**, fontes carregadas de forma não-bloqueante, `robots.txt` e metatags **Open Graph / Twitter Card** completas.
- **Backend (API REST + Cron):** API modular em **NestJS + Prisma ORM + MySQL 8** (`api.prosperaks.com.br`), com validação estrita de DTOs, engine PDFKit, integração Mercado Pago e Web Push VAPID.

### Métricas Reais Medidas via Google Lighthouse (Build de Produção)

| Categoria | Mobile (4G simulado) | Desktop |
| :--- | :---: | :---: |
| **Desempenho (Performance)** | **94** (`FCP 1.5 s` · `LCP 2.6 s` · `CLS 0.084`) | **100** (`FCP 0.4 s` · `LCP 0.6 s` · `TBT 0 ms`) |
| **Acessibilidade (Accessibility)** | **100** | **100** |
| **Práticas Recomendadas (Best Practices)** | **100** | **100** |
| **SEO** | **100** | **100** |

---

## 🛡️ CIBERSEGURANÇA, PRIVACIDADE (LGPD) E QUALIDADE VERIFICADA

Projetado sob **Security by Design** e **Defense in Depth**, alinhado a **OWASP Top 10**, **PCI-DSS** e **LGPD (Lei nº 13.709/2018)**:

- **Rate Limiting & Anti-Força Bruta:** `ThrottlerModule` + `ThrottlerGuard` globais (`120 req/min` por IP) e limites estritos nas rotas de autenticação (`@Throttle`: `10 req/min` em login/cadastro/recuperação; `5 req/min` em reenvio de verificação), com `trust proxy` para leitura exata do IP atrás de proxy reverso.
- **Webhook Mercado Pago *Fail-Closed* (`HMAC-SHA256`):** Exige assinatura `x-signature` válida em tempo constante sempre que o segredo estiver configurado (rejeitando ausência ou assinatura inválida com `401 Unauthorized`) e garante idempotência financeira contra notificações repetidas.
- **Headers HTTP & CSP Estrita:** `Helmet` ativo na API e política completa em `_headers` no Cloudflare Pages (`Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` e `Content-Security-Policy` sem `'unsafe-inline'` em `script-src`, liberando estritamente origens da API e checkout oficial).
- **CORS Estrito & Isolamento Multi-Tenant (*Zero-Trust*):** CORS fechado em produção para as origens oficiais do frontend e `FamilyScopeInterceptor` global extraindo `familyAccountId` exclusivamente do JWT em todas as consultas.
- **Aritmética Monetária em Centavos Inteiros (`Int`) & Higiene de Sessão:** Zero erros de ponto flutuante em valores financeiros; sessão JWT em `sessionStorage` com expiração por inatividade (*Idle Timeout* de 30 minutos) e logout resiliente.
- **Qualidade Automatizada (100% Aprovada):** **204 testes automatizados** passando após todas as alterações finais (**151 testes / 14 suítes** em Jest no backend + **53 testes / 11 arquivos** em Vitest no frontend) e `tsc --noEmit` estrito com zero erros.

---

## 🛠️ STACK TECNOLÓGICA

| Camada | Tecnologias |
| :--- | :--- |
| **Frontend (PWA)** | React 18, TypeScript (Strict), Vite 5, Tailwind CSS 3, Radix UI / Shadcn/UI, Recharts, Lucide React, Service Worker & Web Push |
| **Backend (API)** | NestJS 10, Node.js 20 LTS, TypeScript (Strict), Prisma ORM 5, MySQL 8, JWT / Passport, Bcrypt, `@nestjs/throttler`, Helmet, PDFKit, Nodemailer (`SMTP_FROM` configurável) |
| **Integrações** | Mercado Pago (Pix & Cartão PCI-DSS + Webhooks HMAC), DeepSeek (**Prosper IA**), Web Push (VAPID), Telegram (escalada para nossa equipe técnica) |
| **Infraestrutura** | Cloudflare Pages (Frontend Edge + `_headers`/`_redirects`) + cPanel Node.js / MySQL 8 (API) |

---

## 🔖 GOVERNANÇA DE RELEASES E VERSIONAMENTO (SemVer)

O **PROSPERAKS** adota **Versionamento Semântico (`MAJOR.MINOR.PATCH` — SemVer 2.0.0)**, exibindo a versão ativa no rodapé de `Configurações` (`v1.5.0`):
- **MAJOR (`1.x.x`):** Arquitetura base de produção e contratos principais.
- **MINOR (`x.5.x`):** Ciclos evolutivos (`v1.2` Freemium, `v1.3` Checkout PCI-DSS, `v1.4` Suporte IA 24/7, **`v1.5` Identidade PROSPERAKS, Receitas, Saldo Auditável, Horizonte de Saldos, Relatórios Consultivos & Modelo 2**).
- **PATCH (`x.x.y`):** Hotfixes cirúrgicos e melhorias de estabilidade sem quebra de compatibilidade.

---

## 🔒 PROPRIEDADE INTELECTUAL E SEGURANÇA OPERACIONAL

Este software é de propriedade exclusiva da **Aksurim Software**. Por políticas de **Segurança Operacional (OpSec)** e proteção dos dados de nossos clientes, credenciais, topologia privada de servidores, variáveis de ambiente e documentação estratégica interna são mantidos sob acesso restrito à engenharia autorizada.

<div align="center">
  <br/>
  <p><b>PROSPERAKS</b> — Organize hoje. Prospere sempre!</p>
  <p>Desenvolvido com excelência técnica, segurança e visão de produto por <b>Aksurim Software</b>.</p>
  <p>© 2024 - 2026 Aksurim Software — Todos os direitos reservados.</p>
</div>
