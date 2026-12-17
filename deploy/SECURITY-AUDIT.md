# Auditoria de Segurança, Privacidade e Publicação — PROSPERAKS v1.5.0

Relatório de auditoria técnica pré-lançamento — Modelo 2 (`https://prosperaks.com.br` no **Cloudflare Pages** + `https://api.prosperaks.com.br` na **SuperDomínios**).

Data da auditoria: 2026-12-17  
Responsável: Joannderson Lucena (Aksurim Software)

---

## 1. Blindagem de Documentação Interna e Credenciais

| Item verificado | Resultado | Status |
|---|---|---|
| `/docs/*.md` técnicos protegidos | Apenas `docs/brand-kit/*` rastreados; documentos estratégicos ignorados por `.gitignore` | ✅ |
| `.env` e chaves privadas | Zero arquivos `.env`, `.pem` ou `.key` no Git (`git ls-files`); apenas `.env.example` versionados | ✅ |
| `frontend/dist/.htaccess` | Removido antes dos commits para não expor regras Apache antigas | ✅ |

---

## 2. Proteção contra Força Bruta, CORS & Webhook Fail-Closed

- **Rate Limiting (`@nestjs/throttler` + `trust proxy`):**
  - `backend/src/main.ts`: `expressApp.set?.('trust proxy', 1)` habilitado para leitura do IP real atrás da Cloudflare / Passenger.
  - `backend/src/app.module.ts`: `ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }])` com `ThrottlerGuard` registrado como primeiro `APP_GUARD` global.
  - `backend/src/auth/auth.controller.ts`: `@Throttle` estrito em `register`, `login`, `forgot-password`, `reset-password` (`10 req/min` por IP) e `resend-verification` (`5 req/min`).
- **CORS Estrito em Produção:**
  - `backend/src/main.ts`: em `NODE_ENV === 'production'`, fallback fechado para `['https://prosperaks.com.br', 'https://www.prosperaks.com.br']` (sem wildcard `*`), com suporte explícito a `OPTIONS`.
- **Webhook Mercado Pago Fail-Closed (`HMAC-SHA256`):**
  - `backend/src/plan/plan-payment.service.ts`: quando `MP_WEBHOOK_SECRET` está configurado, exige obrigatoriamente o cabeçalho `x-signature` (rejeitando com `401 Unauthorized` tanto ausência quanto assinatura inválida), validado por teste unitário dedicado em `plan-payment.service.spec.ts`.

---

## 3. Headers de Segurança HTTP & CSP (Cloudflare Pages + Backend)

- **Backend:** `helmet()` ativo em `backend/src/main.ts`.
- **Frontend (`frontend/public/_headers` → `frontend/dist/_headers`):**
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(self)`
  - `Content-Security-Policy` estrita (`default-src 'self'`, `script-src` sem `'unsafe-inline'` liberando apenas `'self'` e SDK oficial do Mercado Pago `www.mercadopago.com` / `*.mercadopago.com` / `*.mlstatic.com`, `connect-src` restrito a `api.prosperaks.com.br` e Mercado Pago, `frame-ancestors 'none'`, `object-src 'none'`, `upgrade-insecure-requests`).
- **Fallback SPA:** `frontend/public/_redirects` (`/* /index.html 200`).

---

## 4. Integridade do Código, Multi-Tenancy, XSS e SQL Injection

| Verificação | Resultado | Status |
|---|---|---|
| SQL Injection (`$queryRawUnsafe` / `$executeRawUnsafe`) | Nenhuma query recebe entrada do usuário; apenas DDL estático idempotente (`CREATE TABLE IF NOT EXISTS`) em `announcement.service.ts` e `plan-payment.service.ts` | ✅ |
| XSS (`dangerouslySetInnerHTML`, `innerHTML`, `eval`) | Zero ocorrências em `frontend/src` | ✅ |
| Isolamento Multi-Tenant (`FamilyScopeInterceptor`) | Guards globais `JwtAuthGuard`, `RolesGuard`, `PlanGuard` e escopo obrigatório derivado do JWT, coberto por `multi-tenant-isolation.spec.ts` | ✅ |
| Sessão JWT no Frontend | Armazenada em `sessionStorage` com Idle Timeout de 30 minutos | ✅ |
| TypeScript Estrito (`tsc --noEmit`) | Backend e Frontend com `strict: true` — 0 erros | ✅ |

---

## 5. Auditoria de Dependências (`npm audit --omit=dev`)

- **Workspace raiz:** `0 vulnerabilities`.
- **Frontend (`npm --prefix frontend audit fix`):** vulnerabilidades de alta severidade em `follow-redirects` corrigidas no `frontend/package-lock.json`. Permanece apenas `react-router-dom` v6 (único aviso remanescente de *SSR Hydration*, não aplicável à arquitetura SPA client-side, planejado para atualização major controlada no futuro).

---

## 6. Suítes de Testes, Builds & Lighthouse (Pré-Merge)

| Verificação | Resultado observado | Status |
|---|---|---|
| Backend (`npm --prefix backend test`) | **14 suítes / 151 testes passando** (`0` falhas) | ✅ |
| Frontend (`npm --prefix frontend test`) | **11 arquivos / 53 testes passando** (`0` falhas) | ✅ |
| Build Backend (`nest build`) | Concluído sem erros | ✅ |
| Build Frontend (`build:sw && tsc && vite build`) | Concluído sem erros (`dist/_headers`, `dist/_redirects`, `dist/robots.txt`, assets `.webp`) | ✅ |
| Google Lighthouse Mobile (4G simulado) | Performance **94** · Accessibility **100** · Best Practices **100** · SEO **100** | ✅ |
| Google Lighthouse Desktop | Performance **100** · Accessibility **100** · Best Practices **100** · SEO **100** | ✅ |

---

## Conclusão

Repositório auditado e endurecido para produção no **Modelo 2** (`https://prosperaks.com.br` + `https://api.prosperaks.com.br`), pronto para merge na `master`, deploy e execução das 4 auditorias públicas pós-publicação (`PageSpeed Insights`, `Security Headers`, `Qualys SSL Labs` e `LinkedIn Post Inspector`).
