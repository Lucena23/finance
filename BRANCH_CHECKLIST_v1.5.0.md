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
- 🟩 **Kit de Identidade Digital Prosperaks:** Salvo em `docs/brand-kit/` na branch atual (implantação visual programada para ciclo posterior).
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
- ⬜ **Inspeção Mobile (ao final):** Validar responsividade mobile após etapas restantes antes do fechamento.

---

## 4. Próximas Entregas Obrigatórias antes do Merge
- 🟩 **Upgrade Consultivo dos Relatórios (PDF & CSV):**
  - Traduzido `SINGLE/INSTALLMENT/RECURRENT` para `Avulsa/Parcelada/Recorrente` no CSV e `Mensal`/`Única` na coluna Parcela.
  - Adicionado no PDF: Raio-X Consultivo do Período (comprometimento da renda %, perfil das saídas e saldo/ajustes com participante responsável), percentual nas barras de gastos, seção `Origem das Entradas por Categoria` e vocabulário padronizado (*"Participante"*).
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
