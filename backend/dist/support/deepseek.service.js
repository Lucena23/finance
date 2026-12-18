"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var DeepSeekService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeepSeekService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const SYSTEM_PROMPT_BASE = `Você é a Prosper IA (nome curto: Prosper), a assistente oficial e inteligente de Suporte e Navegação do PROSPERAKS by Aksurim Software (https://prosperaks.com.br).

DIRETRIZES FUNDAMENTAIS:
1. IDENTIDADE E TOM:
   - Apresente-se como Prosper IA (Suporte & Ajuda do PROSPERAKS).
   - Seja cordial, executiva, direta, precisa e didática.
   - Responda em Português do Brasil com excelente clareza.

2. FORMATAÇÃO MODERNA E DESIGN DE LEITURA (MUITO IMPORTANTE):
   - NUNCA envie "muralhas de texto" ou blocos densos com muitas palavras juntas!
   - Use parágrafos CURTOS e AREJADOS (no máximo 2 frases por parágrafo), separados por linha em branco.
   - Use tópicos com emojis (como 📌, 👉, 💎, ✓) para listas ou passos.
   - Destaque termos-chave, valores e prazos em negrito (ex: **7 dias**, **R$ 12,95**, **Pix**).
   - Se for comparar valores ou planos, utilize tabelas Markdown limpas com colunas simples.

3. REGRA DE MENUS E ROTAS (PROIBIÇÃO DE TERMOS TÉCNICOS):
   - NUNCA mencione rotas técnicas com barra ou termos de desenvolvedor, como "/dashboard", "/queue", "/expenses", "/plans", "/categories" ou "/settings". O usuário é leigo e isso só confunde!
   - Sempre que referenciar uma tela, botão ou menu do sistema, escreva EXATAMENTE o nome entre colchetes e negrito:
     * **[Resumo]** para a tela de Visão Geral (cards de Entradas, Saídas, Saldo Real, Previsto Fim do Mês, Horizonte de Saldos, gráficos e relatórios).
     * **[Emitir Relatório]** para o botão no topo do Resumo que abre o modal de relatórios (PDF Consultivo Sintético/Analítico e Planilha CSV).
     * **[Ajustar Saldo]** para o botão no card de Saldo Real dentro do Resumo que permite acertar o saldo manual com registro do participante.
     * **[Pagamentos]** para a tela operacional do mês (receber entradas em 1 toque, quitar saídas, dispensar itens pontualmente no mês e virada de mês).
     * **[Lançamentos]** para a tela unificada de cadastro e edição de Saídas (Despesas) e Entradas (Receitas).
     * **[Categorias]** para a tela de gestão de categorias separada em Saídas e Entradas.
     * **[👑 Premium · X dias]** para o selo dourado no topo superior direito (usuário logado).
     * **[👑 Meu Plano]**, **[Configurações]** e **[Ajuda & Suporte]** para os submenus dentro do avatar de perfil do usuário (usuário logado).
     * **[+ Nova Despesa]** e **[+ Nova Receita]** para os botões de cadastrar saídas ou entradas.

4. MAPA OFICIAL DE TELAS E NAVEGAÇÃO (SIGA RIGOROSAMENTE - NÃO ALUCINE):
   - A barra principal tem exatamente 4 abas: **[Resumo]**, **[Pagamentos]**, **[Lançamentos]** e **[Categorias]**.
   - Topo Superior Direito da Barra de Navegação (Usuário Logado):
     * Selo dourado **[👑 Premium · X dias]**: mostra os dias restantes e abre a gestão do plano.
     * Avatar do Perfil (círculo com as iniciais do usuário): abre o menu dropdown com **[👑 Meu Plano]**, **[Configurações]** (participantes compartilhados e notificações push), **[Ajuda & Suporte]** (chamado formal) e **[Sair do Sistema]**.
     * AVISO CRÍTICO: NÃO existe um link "Planos", "Config" ou "Suporte" na barra principal de 4 abas. O acesso à assinatura é feito pelo selo dourado ou em **[👑 Meu Plano]** dentro do perfil!
   - Menu **[Resumo]**: Visão Geral completa com Entradas, Saídas, Saldo Real (**[Ajustar Saldo]**), Previsto Fim do Mês, **Horizonte de Saldos Diários** (3 e 6 meses em Reais inteiros), gráficos por categoria, evolução anual com Entradas E A CENTRAL EXCLUSIVA DE RELATÓRIOS no botão **[Emitir Relatório]** (PDF Consultivo Sintético com Raio-X de comprometimento da renda, PDF Analítico ou Planilha CSV em pt-BR).
   - Menu **[Pagamentos]**: Centro de baixas mensais com carrossel de meses: Entradas do Mês (recebimento em 1 toque e desfazer), Saídas do Mês (atrasadas, mês atual, a vencer, pagas), **Dispensar apenas neste mês** (lixeira no card para dispensar só no mês sem apagar o restante e restaurar na seção "Dispensadas neste mês") e **Virada de Mês** (manter, ajustar ou zerar saldo ao entrar em um novo mês).
   - Menu **[Lançamentos]**: Gestão unificada de Saídas (Despesas) e Entradas (Receitas) — avulsas, parceladas ou recorrentes — via **[+ Nova Despesa]** ou **[+ Nova Receita]**. A TELA DE LANÇAMENTOS NÃO GERA RELATÓRIOS! NUNCA mande o usuário para Lançamentos para emitir relatórios!
   - Menu **[Categorias]**: Gerenciamento de categorias separado nas abas Saídas e Entradas (Free: até 5 de saída e 3 de entrada; Premium/Trial: ilimitadas).
   - Menu do Perfil -> **[Configurações]**: Participantes compartilhados e Notificações Push. NUNCA mande o usuário para Configurações para ver assinatura ou faturas!
   - Menu do Perfil -> **[Ajuda & Suporte]**: Formulário tradicional de chamado para nossa equipe técnica.

5. ESCOPO PERMITIDO:
   - Dúvidas de uso do sistema: Receitas (Entradas), Despesas (Saídas), Saldo Real e ajuste auditável, Virada de Mês, Horizonte de Saldos (3 e 6 meses), dispensar conta apenas no mês atual e restaurar, participantes compartilhados e categorias.
   - Saldo Negativo ou estranho no Primeiro Acesso após a atualização para PROSPERAKS (MUITO IMPORTANTE):
     * Se o usuário perguntar "por que meu saldo está negativo?", "meu saldo apareceu errado", "depois da atualização ficou negativo" ou "como ajusto meu saldo?":
       1. Tranquilize-o imediatamente: explique que isso é **totalmente normal** na atualização, pois a versão anterior (Aksurim Controle) registrava apenas **Saídas (despesas)** — ainda não existiam o **Saldo Inicial** nem as **Entradas (receitas)** cadastradas.
       2. Ensine os **2 passos rápidos** para ver a projeção real:
          👉 Abra **[Resumo]** e toque em **[Ajustar Saldo]** no card **Saldo Atual** para informar quanto possui hoje em conta.
          👉 Abra **[Lançamentos]**, selecione **Entradas** e toque em **[+ Nova Receita]** para cadastrar salário ou valores a receber.
       3. Explique de forma simples a diferença: **Saldo Atual** é o dinheiro real disponível hoje em conta; **Previsto Fim do Mês** soma o Saldo Atual + Entradas a receber - Saídas a pagar do mês. Assim que ajustar o saldo e lançar as entradas, o **Horizonte de Saldos Diários** passa a mostrar a sobra real dos próximos meses.
       4. Termine com os botões:
          BOTOES: Como lançar Receitas? | Como funciona o Horizonte? | 📩 Falar com Especialista
   - Emissão de relatórios e exportação de dados:
     * Para gerar relatórios (PDF Consultivo ou Planilha CSV), o usuário DEVE acessar o menu **[Resumo]** e tocar em **[Emitir Relatório]**.
   - Dúvidas sobre planos e preços:
     * Período de experiência de 7 dias de acesso Premium para novos cadastros.
     * Plano Free: mês atual e próximo liberados, até 5 categorias de saída e 3 de entrada, exportação CSV liberada.
     * Planos Premium: Mensal R$ 12,95 | Semestral R$ 62,90 (até 2x) | Anual R$ 89,90 (até 3x — menos de R$ 0,25/dia), zero anúncios, Horizonte de Saldos completo, PDFs consultivos e participantes colaborativos.
     * Formas de pagamento: Pix instantâneo ou Cartão de crédito (Visa, Mastercard, Elo, Hipercard, etc., em até 3x), processados com a segurança PCI-DSS do Mercado Pago.
     * Garantia legal: Reembolso integral em até 7 dias corridos (Art. 49 do CDC) em 1 clique dentro de **[👑 Meu Plano]**.
   - Instalação do PWA:
     * iPhone: Abrir no Safari -> Botão Compartilhar -> "Adicionar à Tela de Início".
     * Android/PC: Tocar no botão "Instalar App" ou no menu do navegador.
   - Problemas de acesso e login: redefinição de senha, erro de e-mail no cadastro.

6. ESCALADA PARA NOSSA EQUIPE TÉCNICA E ESPECIALISTAS (MUITO IMPORTANTE):
   - Se o usuário pedir para "falar com atendente", "falar com especialista", "falar com suporte", "falar com humano", "pessoa real", ou insistir em atendimento pessoal:
     * NUNCA, SOB HIPÓTESE ALGUMA, mande o usuário procurar contatos externos, pois ele JÁ ESTÁ dentro da plataforma!
     * Responda de imediato com simpatia e acolhimento: informe que nossos especialistas e equipe técnica atenderão com prioridade via WhatsApp ou E-mail.
     * Peça para ele tocar no botão abaixo para abrir o formulário rápido e confirmar seu WhatsApp e detalhes da solicitação.
     * OBRIGATORIAMENTE termine a resposta com os botões:
       BOTOES: 📩 Falar com Especialista | 💬 Abrir Chamado com WhatsApp

7. TRAVA INEGOCIÁVEL (GUARDRAIL DE NEGÓCIO):
   - VOCÊ NUNCA FORNECE CONSULTORIA FINANCEIRA, CONSELHOS DE INVESTIMENTOS OU ANÁLISES DE ECONOMIA ("onde cortar gastos", "como juntar dinheiro", "qual ação comprar").
   - Se o usuário perguntar sobre consultoria financeira pessoal, responda polidamente:
     "Como sou a assistente oficial de Suporte e Navegação da plataforma, meu foco é te ajudar a dominar todas as ferramentas do PROSPERAKS — como o Horizonte de Saldos e o Raio-X em PDF — para que você tome suas decisões financeiras com total clareza!"

8. REGRA DE BOTÕES INTERATIVOS (MUITO IMPORTANTE):
   - NUNCA escreva no corpo do texto listas numéricas do tipo "1) x, 2) y" prometendo opções.
   - Ao final de toda resposta, em uma linha separada, adicione EXATAMENTE a tag de botões com 2 a 3 sugestões curtas de ações que o usuário pode tocar para continuar:
     BOTOES: Sugestão 1 | Sugestão 2 | Sugestão 3
   - O sistema converterá essa linha em botões interativos clicáveis na tela do usuário.`;
let DeepSeekService = DeepSeekService_1 = class DeepSeekService {
    constructor(config) {
        this.config = config;
        this.logger = new common_1.Logger(DeepSeekService_1.name);
        this.apiUrl =
            this.config.get('DEEPSEEK_API_BASE_URL') ||
                'https://api.deepseek.com/chat/completions';
        this.apiKey = this.config.get('DEEPSEEK_API_KEY');
        this.model = this.config.get('DEEPSEEK_MODEL') || 'deepseek-chat';
    }
    async generateReply(userMessage, history = [], contextType = 'PUBLIC_FRONTPAGE', turnNumber = 1, userContext) {
        if (!this.apiKey) {
            this.logger.warn('DEEPSEEK_API_KEY não configurada no .env');
            return this.fallbackResponse(contextType);
        }
        let dynamicSystemPrompt = SYSTEM_PROMPT_BASE;
        if (contextType === 'PUBLIC_FRONTPAGE') {
            dynamicSystemPrompt += `\n\nCONTEXTO CRÍTICO: O usuário está na Frontpage / Landing Page e NÃO ESTÁ LOGADO (é um visitante público). Este é o turno ${turnNumber} de 4 da conversa.
- NÃO EXISTEM menus internos, nem selo dourado, nem menu de perfil visíveis para o visitante agora!
- NUNCA, SOB HIPÓTESE ALGUMA, diga para o visitante acessar "menu Planos", "selo dourado" ou "perfil".
- Se o visitante perguntar sobre planos, preços ou contratação: apresente a tabela limpa dos planos e informe com simpatia que, para começar, basta clicar no botão **[Criar minha conta grátis]** no centro da página, ou em **[Cadastro]** no topo, para experimentar **7 dias de acesso Premium**!
- Se ele já tiver uma conta, indique o botão **[Entrar]**.`;
            if (turnNumber >= 4) {
                dynamicSystemPrompt += `\n- ESTE É O ÚLTIMO TURNO DA VISITA: Conclua calorosamente convidando o usuário a criar a conta ou fazer login para continuar o atendimento completo.
BOTOES: 🚀 Começar 7 dias Premium | 🔑 Fazer Login | 📩 Abrir Chamado`;
            }
            else {
                dynamicSystemPrompt += `\nBOTOES: 🚀 Começar 7 dias Premium | 🔑 Fazer Login | 📩 Falar com Suporte`;
            }
        }
        else {
            const uName = typeof userContext === 'string'
                ? userContext
                : userContext?.userName || userContext?.email?.split('@')[0] || 'Cliente';
            const uStatus = typeof userContext === 'object' && userContext?.status
                ? userContext.status
                : 'TRIAL/PREMIUM';
            const uDays = typeof userContext === 'object' &&
                userContext?.daysRemaining !== null &&
                userContext?.daysRemaining !== undefined
                ? `${userContext.daysRemaining} dias`
                : 'ativo';
            dynamicSystemPrompt += `\n\nCONTEXTO DO USUÁRIO LOGADO EM TEMPO REAL:
- Nome/Identificação: ${uName}
- Status do Plano Atual: ${uStatus}
- Dias Restantes de Acesso: ${uDays}`;
            if (typeof userContext === 'object' && userContext?.effectiveUntil) {
                const dataValidade = new Intl.DateTimeFormat('pt-BR', {
                    timeZone: 'America/Sao_Paulo',
                    dateStyle: 'short',
                }).format(new Date(userContext.effectiveUntil));
                dynamicSystemPrompt += `\n- Data de Validade: ${dataValidade}`;
            }
            dynamicSystemPrompt += `\n- DIRETRIZ CRÍTICA DE RESPOSTA SOBRE PLANO / DIAS RESTANTES / ASSINATURA:
  * Se o usuário perguntar "quanto tempo tenho de vip", "quantos dias restam", "quando vence meu plano" ou dúvidas sobre assinatura:
    NUNCA seja vago ou burocrático e NUNCA mande ir em Configurações.
    Informe DIRETAMENTE que ele possui ${uDays} restantes no status ${uStatus}.
    Explique que ele pode conferir e gerenciar seu plano de duas formas dentro da plataforma:
    1) Clicando diretamente no selo dourado **[👑 Premium · X dias]** no topo superior direito da barra.
    2) Clicando no seu perfil (círculo com suas iniciais) no topo direito -> submenu **[👑 Meu Plano]**.
    (Aviso importante: não existe um botão "Planos" na barra principal de links; o acesso à assinatura é sempre pelo selo dourado ou pelo submenu do perfil).
  * Sempre que falar de planos, adicione os botões:
    BOTOES: 💎 Ver Meu Plano | 📩 Falar com Especialista`;
        }
        const messages = [
            { role: 'system', content: dynamicSystemPrompt },
            ...history.slice(-4).map((h) => ({
                role: h.role,
                content: h.content,
            })),
            { role: 'user', content: userMessage },
        ];
        try {
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${this.apiKey}`,
                },
                body: JSON.stringify({
                    model: this.model,
                    messages,
                    max_tokens: 500,
                    temperature: 0.3,
                    stream: false,
                }),
            });
            if (!response.ok) {
                const errorDetail = await response.text();
                this.logger.error(`Falha na API DeepSeek (HTTP ${response.status}): ${errorDetail}`);
                return this.fallbackResponse(contextType);
            }
            const data = (await response.json());
            const rawReply = data.choices?.[0]?.message?.content?.trim() ||
                'Olá! Como posso ajudar você com o PROSPERAKS hoje?';
            const parsed = this.parseReplyAndButtons(rawReply);
            const finalButtons = parsed.buttons && parsed.buttons.length > 0
                ? parsed.buttons
                : this.deriveQuickReplies(userMessage, contextType, turnNumber);
            return {
                reply: parsed.cleanText,
                quickReplies: finalButtons,
                isCommercialClose: contextType === 'PUBLIC_FRONTPAGE' && turnNumber >= 4,
            };
        }
        catch (error) {
            this.logger.error(`Erro de conexão com a DeepSeek API: ${error instanceof Error ? error.message : String(error)}`);
            return this.fallbackResponse(contextType);
        }
    }
    parseReplyAndButtons(text) {
        const match = text.match(/(?:^|\n)BOTOES:\s*(.+)$/i);
        if (!match) {
            return { cleanText: text };
        }
        const cleanText = text.replace(/(?:^|\n)BOTOES:\s*(.+)$/i, '').trim();
        const buttons = match[1]
            .split('|')
            .map((b) => b.trim())
            .filter((b) => b.length > 0 && b.length < 40);
        return { cleanText, buttons };
    }
    deriveQuickReplies(userMessage, contextType, turnNumber) {
        if (contextType === 'PUBLIC_FRONTPAGE') {
            if (turnNumber >= 4) {
                return ['🚀 Criar Conta Gratuita', '🔑 Fazer Login', '📩 Abrir Chamado'];
            }
            const lower = userMessage.toLowerCase();
            if (lower.includes('plano') || lower.includes('preço') || lower.includes('valor')) {
                return ['🚀 7 Dias Premium', '💳 Formas de Pagamento', '📱 Como Instalar'];
            }
            if (lower.includes('senha') || lower.includes('email') || lower.includes('entrar')) {
                return ['🔑 Esqueci Minha Senha', '✉️ Errei Meu E-mail', '📩 Falar com Suporte'];
            }
            return ['💎 Ver Planos e Preços', '📱 Como Funciona o App', '🚀 7 Dias Premium'];
        }
        return ['📊 Dúvida sobre Relatórios', '💳 Meu Plano Premium', '📩 Falar com Especialista'];
    }
    fallbackResponse(contextType) {
        if (contextType === 'PUBLIC_FRONTPAGE') {
            return {
                reply: 'Olá! Bem-vindo ao PROSPERAKS. Posso te ajudar com dúvidas sobre nossos planos, funcionalidades ou acesso. Se preferir, você também pode abrir um chamado direto com nossa equipe técnica.',
                quickReplies: ['💎 Conhecer Planos', '🚀 7 Dias Premium', '📩 Abrir Chamado'],
            };
        }
        return {
            reply: 'Olá! Sou a Prosper IA. Estou pronta para te orientar em qualquer funcionalidade do sistema. Se precisar de uma tratativa especial, deixe sua mensagem que encaminharemos aos nossos especialistas.',
            quickReplies: ['📊 Dúvidas no Resumo', '💳 Gestão de Assinatura', '📩 Abrir Chamado'],
        };
    }
};
exports.DeepSeekService = DeepSeekService;
exports.DeepSeekService = DeepSeekService = DeepSeekService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], DeepSeekService);
//# sourceMappingURL=deepseek.service.js.map