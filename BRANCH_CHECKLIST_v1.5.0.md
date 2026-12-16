# Checklist Vivo da Branch `feature/v1.5.0-receitas-ux-vendas`

> **Documento temporário de controle da branch.**  
> Manter atualizado a cada entrega e **excluir antes do merge final na `master`** (conforme combinado com Joannderson Lucena).

---

## 1. Base concluída na v1.5.0
- 🟩 **Etapa 0 — Isolamento & Banco Local:** Branch `feature/v1.5.0-receitas-ux-vendas` criada e MySQL Docker local (`localhost:3307`) sincronizado.
- 🟩 **Etapa 1 — Backend Receitas, Saldo Auditável, Virada de Mês e Horizonte:** Schema aditivo, módulos `/incomes`, `/income-items`, `/balance` e testes Jest (13/13 suítes aprovadas na entrega).
- 🟩 **Etapa 2 — Navegação Limpa em 4 Abas & Dark Mode:** `Resumo | Pagamentos | Lançamentos | Categorias`, `MonthCarousel` compacto, zero anúncios em contas Premium/Trial.
- 🟩 **Etapa 3 — Telas Operacionais:** Categorias (`Saídas | Entradas`), Lançamentos unificados, Pagamentos com recebimento em 1 toque, ajuste de saldo auditável e Modal de Virada de Mês.
- 🟩 **Etapa 4 — Visão Geral Estilo Pierre & Horizonte de Saldos:** Novo `SummaryCards`, matriz `BalanceHorizonMatrix` (3 e 6 meses), evolução com `Entradas`, PDF 2x2 e CSV unificado (`14/14` suítes backend, `9/9` arquivos frontend).
- 🟩 **Kit de Identidade Digital Prosperaks:** Salvo em `docs/brand-kit/` na branch atual (implantação visual programada para ciclo posterior).
- 🟩 **Massa Realista no Docker Local (`teste01`):** Conta `joanndersonlucena@hotmail.com` populada com Nov/2026–Jun/2027, Premium ativo no Docker e auditoria simulada.

---

## 2. Rodada de Correções Visuais (Inspeção Desktop)
- 🟩 **Service Worker congelando CSS em desenvolvimento:** Desabilitado registro e realizada limpeza automática de SW/caches `aksurim-*` em `import.meta.env.DEV`; `CACHE_VERSION` elevado para `v3` excluindo `/src/`, `/@vite/`, `/node_modules/`.
- 🟩 **Modal "Ajustar Saldo Real" (e "Virada de Mês") com corte/rolagem horizontal no PC:** Ajustado `DialogContent` para `sm:max-w-[500px] max-w-[calc(100vw-2rem)] overflow-x-hidden`, `<form className="min-w-0">` e `break-words` no histórico do último ajuste.
- 🟩 **Widget IA-ksurim fora do lugar e translúcido na LoginPage e AppShell:** Retirado `<IaKsurimWidget isPublic />` de dentro do `<main>` flex na `LoginPage.tsx` e corrigido cache de CSS pelo Service Worker.
- 🟩 **Campos de Data brancos no Modal "Emitir Relatório":** Aplicado `bg-background border-input text-foreground [color-scheme:dark]` nos inputs `report-start-date` e `report-end-date`.
- 🟩 **Espaçamento no card de Entradas (`MonthlyIncomeList`):** Adicionado separador `·` entre categoria/data prevista e membro/data recebida.

---

## 3. Pontos em Debate (Aguardando Decisão)
- ⬜ **[EM DEBATE] Exclusão/baixa pontual no mês vs. todos os lançamentos futuros (tela Pagamentos):** Definir regra exata para dispensar/pular uma ocorrência específica do mês sem apagar a recorrência/parcelamento inteiro, mantendo rastreabilidade em subseção dedicada ou cancelada/dispensada.
- ⬜ **[EM DEBATE] Identidade visual / destaque do menu "Pagamentos":** Definir se recebe cor de destaque sutil (ex.: ciano/esmeralda da marca no ícone ou pill ativo) mantendo harmonia no Dark Theme para ficar claro que ali é o centro de baixas e controle mensal.
- ⬜ **Inspeção Desktop completa + Inspeção Mobile:** Validar todas as telas após as correções acima.

---

## 4. Próximas Entregas Obrigatórias antes do Merge
- ⬜ **Upgrade Consultivo dos Relatórios (PDF & CSV):**
  - Traduzir `SINGLE/INSTALLMENT/RECURRENT` para `Avulsa/Parcelada/Recorrente` no CSV e `1/0` para `Recorrente`.
  - Adicionar no PDF: Raio-X de comprometimento da renda (%), percentual escrito nas barras por categoria, origem das receitas por categoria, saldo inicial/ajustes do período com responsável e padronizar vocabulário (*"Participante"*).
- ⬜ **Etapa 5 — Nova FrontPage Comercial (`LandingPage.tsx`) + Prompts de Mídia:**
  - Página inicial focada 100% em vendas e apresentação do produto (não em changelog).
  - Entrega passo a passo de prompts de geração de imagens e vídeos para criação dos ativos e publicação na página.
- ⬜ **Etapa 6 — Catálogo da IA-ksurim, Docs e SemVer `1.5.0`:**
  - Atualizar `docs/IA_KSURIM_CATALOGO_CONHECIMENTO.md` e `backend/src/support/deepseek.service.ts` com todo o novo fluxo (Resumo, Pagamentos, Lançamentos, Categorias, Receitas, Saldo auditável, Virada de Mês e Horizonte de Saldos).
  - Atualizar `docs/BLUEPRINT.md`, `docs/ARCHITECTURE.md`, `CHANGELOG.md` e bump de versão para `1.5.0`.
- ⬜ **Fechamento & Deploy em Produção:**
  - Rodar 100% das suítes de testes + lint + builds finais (`backend` e `frontend`).
  - **Remover `BRANCH_CHECKLIST_v1.5.0.md`** antes do merge.
  - Merge autorizado na `master`, `npx prisma migrate deploy` no banco online e deploy.

---

## 5. Backlog Futuro (Pós-v1.5.0)
- ⬜ Implantação completa da marca **Prosperaks** (`docs/brand-kit`): aplicação de logos, favicon, ícones PWA, placa de marketing e atualização do `manifest.json` / textos institucionais.
