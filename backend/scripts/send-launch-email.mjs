import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..');
const require = createRequire(path.join(backendRoot, 'package.json'));

function loadDotEnvIfNeeded() {
  const envPath = path.join(backendRoot, '.env');
  if (!fs.existsSync(envPath)) return;

  const raw = fs.readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx <= 0) continue;

    const key = trimmed.slice(0, eqIdx).trim();
    let value = trimmed.slice(eqIdx + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (process.env[key] === undefined || process.env[key] === '') {
      process.env[key] = value;
    }
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function extractFirstName(fullName) {
  const cleaned = String(fullName || '').trim();
  if (!cleaned) return 'Cliente';
  return cleaned.split(/\s+/)[0] || 'Cliente';
}

function maskEmail(email) {
  const [local, domain] = String(email || '').split('@');
  if (!local || !domain) return '***';
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

function loadLogoDataUriOrAttachment() {
  const logoModulePath = path.join(backendRoot, 'dist', 'auth', 'logo-data.js');
  if (fs.existsSync(logoModulePath)) {
    try {
      const mod = require(logoModulePath);
      if (mod?.LOGO_FULL_BASE64) {
        return {
          src: 'cid:prosperaks-logo',
          attachment: {
            filename: 'logo-prosperaks.png',
            content: mod.LOGO_FULL_BASE64,
            encoding: 'base64',
            cid: 'prosperaks-logo',
          },
        };
      }
    } catch {
      // fallback para URL pública abaixo
    }
  }

  return {
    src: 'https://prosperaks.com.br/logo-dark.png',
    attachment: null,
  };
}

function buildLaunchEmailContent({ firstName, logoSrc }) {
  const safeName = escapeHtml(firstName);
  const subject = `🚀 ${firstName}, o Aksurim Controle evoluiu: conheça o novo PROSPERAKS!`;

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>PROSPERAKS — Organize hoje. Prospere sempre!</title>
</head>
<body style="margin:0;padding:0;background-color:#11161A;color:#E5E7EB;font-family:'Montserrat','Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#11161A;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#171F26;border:1px solid #164654;border-top:4px solid #DAF043;border-radius:12px;overflow:hidden;">
          <tr>
            <td align="center" style="padding:32px 28px 18px 28px;background-color:#0A262E;">
              <img src="${logoSrc}" alt="PROSPERAKS — Organize hoje. Prospere sempre!" style="height:58px;max-width:100%;width:auto;display:inline-block;" />
              <p style="margin:10px 0 0 0;font-size:12px;letter-spacing:1.2px;text-transform:uppercase;color:#DAF043;font-weight:700;">
                Organize hoje. Prospere sempre!
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding:28px 28px 12px 28px;font-size:15px;line-height:1.65;color:#D1D5DB;">
              <h1 style="margin:0 0 14px 0;font-size:22px;line-height:1.3;color:#FFFFFF;font-weight:700;">
                Olá, ${safeName}! 👋
              </h1>

              <p style="margin:0 0 14px 0;">
                Cuidar das contas da casa ou da sua rotina não precisa ser complicado — nem depender de planilhas difíceis. Hoje demos um grande passo para deixar o seu controle financeiro ainda mais claro, leve e previsível.
              </p>

              <p style="margin:0 0 16px 0;">
                O <strong>Aksurim Controle</strong> evoluiu e agora é <strong style="color:#DAF043;">PROSPERAKS</strong>, em nosso novo endereço oficial:
                <a href="https://prosperaks.com.br" style="color:#22D3EE;font-weight:700;text-decoration:none;">prosperaks.com.br</a>.
              </p>

              <div style="margin:0 0 20px 0;padding:12px 16px;background-color:#0A262E;border:1px solid #06777F;border-radius:8px;color:#ECFDF5;font-size:14px;">
                ✅ <strong>Fique tranquilo:</strong> seu login, sua senha e todos os seus lançamentos continuam 100% preservados.
              </div>

              <p style="margin:0 0 10px 0;color:#FFFFFF;font-weight:700;font-size:15px;">
                Veja o que já está esperando por você:
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 20px 0;">
                <tr>
                  <td style="padding:8px 0;border-bottom:1px solid #164654;font-size:14px;color:#E5E7EB;">
                    💰 <strong style="color:#FFFFFF;">Entradas e Saldo Real:</strong> acompanhe tudo o que tem a receber e o saldo disponível em tempo real.
                  </td>
                </tr>
                <tr>
                  <td style="padding:8px 0;border-bottom:1px solid #164654;font-size:14px;color:#E5E7EB;">
                    📅 <strong style="color:#FFFFFF;">Horizonte de Saldos (3 e 6 meses):</strong> veja hoje, dia a dia, quanto vai sobrar no fim do mês — antes de qualquer aperto.
                  </td>
                </tr>
                <tr>
                  <td style="padding:8px 0;border-bottom:1px solid #164654;font-size:14px;color:#E5E7EB;">
                    📊 <strong style="color:#FFFFFF;">Relatórios mais inteligentes:</strong> PDFs com Raio-X da sua renda e planilhas prontas para Excel.
                  </td>
                </tr>
                <tr>
                  <td style="padding:8px 0;font-size:14px;color:#E5E7EB;">
                    🤖 <strong style="color:#FFFFFF;">Prosper IA 24/7:</strong> nossa assistente disponível a qualquer hora para tirar dúvidas ou acionar nossa equipe técnica.
                  </td>
                </tr>
              </table>

              <div style="margin:0 0 20px 0;padding:16px;background-color:#11161A;border:1px solid #D97706;border-left:4px solid #F59E0B;border-radius:8px;font-size:14px;line-height:1.6;color:#FDE68A;">
                <p style="margin:0 0 8px 0;font-weight:700;color:#FBBF24;">
                  ⚠️ Importante no seu primeiro acesso (Saldo Inicial):
                </p>
                <p style="margin:0 0 8px 0;color:#E5E7EB;">
                  Se ao abrir a tela o seu <strong>Saldo Atual</strong> ou o <strong>Previsto Fim do Mês</strong> aparecer negativo, <strong>não se assuste!</strong> Como antes o sistema registrava apenas suas <em>Saídas (despesas)</em>, ele ainda não sabe quanto você tem em conta hoje nem suas receitas.
                </p>
                <p style="margin:0;color:#E5E7EB;">
                  É só fazer 2 passos rápidos:<br />
                  1. Em <strong>Resumo</strong>, toque em <strong>Ajustar</strong> no card <em>Saldo Atual</em> para informar quanto tem hoje em conta;<br />
                  2. Em <strong>Lançamentos → Entradas</strong>, cadastre seu salário ou receitas previstas.<br />
                  <em>(Se tiver qualquer dúvida na hora, basta perguntar para a <strong>Prosper IA</strong> ali no canto da tela!)</em>
                </p>
              </div>

              <p style="margin:0 0 22px 0;padding:12px 14px;background-color:#11161A;border:1px solid #164654;border-radius:8px;font-size:13.5px;color:#CBD5E1;">
                🔔 <strong style="color:#DAF043;">Dica de ouro:</strong> ao entrar pela primeira vez, toque em <strong>&ldquo;Ativar alertas e entrar&rdquo;</strong> para receber avisos antes das contas vencerem e nunca mais pagar juros por esquecimento.
              </p>

              <div style="text-align:center;margin:26px 0 20px 0;">
                <a href="https://prosperaks.com.br/login" style="display:inline-block;background-color:#DAF043;color:#11161A !important;text-decoration:none;font-weight:800;font-size:16px;padding:14px 30px;border-radius:8px;">
                  Acessar minha conta no PROSPERAKS →
                </a>
              </div>

              <p style="margin:0 0 8px 0;font-size:12.5px;color:#9CA3AF;text-align:center;">
                Se o botão acima não abrir automaticamente, acesse:<br />
                <a href="https://prosperaks.com.br/login" style="color:#22D3EE;word-break:break-all;">https://prosperaks.com.br/login</a>
              </p>
            </td>
          </tr>

          <tr>
            <td align="center" style="padding:18px 24px 26px 24px;border-top:1px solid #164654;font-size:12px;line-height:1.5;color:#9CA3AF;">
              Precisa de ajuda? Fale com nossos especialistas pelo chat da plataforma ou em
              <a href="mailto:suporte@aksurim.com" style="color:#22D3EE;text-decoration:none;">suporte@aksurim.com</a>.<br />
              © ${new Date().getFullYear()} PROSPERAKS — by Aksurim Software. Todos os direitos reservados.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `Olá, ${firstName}!

O Aksurim Controle evoluiu e agora é PROSPERAKS — Organize hoje. Prospere sempre!
Nosso novo endereço oficial já está no ar: https://prosperaks.com.br/login

Fique tranquilo: seu login, sua senha e todos os seus lançamentos continuam 100% preservados.

Novidades esperando por você:
- Entradas e Saldo Real em tempo real
- Horizonte de Saldos (3 e 6 meses)
- Relatórios em PDF com Raio-X da renda e Planilha CSV
- Prosper IA 24/7 para orientar você

IMPORTANTE NO PRIMEIRO ACESSO (Saldo Negativo):
Se o seu Saldo Atual ou Previsto Fim do Mês aparecer negativo, não se assuste! Antes o sistema registrava apenas Saídas (despesas).
1. Em Resumo, toque em "Ajustar" no card Saldo Atual para informar o valor real disponível hoje.
2. Em Lançamentos -> Entradas, cadastre seu salário ou receitas previstas.

Dica: ao entrar, toque em "Ativar alertas e entrar" para receber avisos antes das contas vencerem.

Acesse agora: https://prosperaks.com.br/login

Dúvidas? suporte@aksurim.com
PROSPERAKS — by Aksurim Software`;

  return { subject, html, text };
}

function parseCliArgs(argv) {
  const args = argv.slice(2);
  let dryRun = false;
  let sendAll = false;
  let testEmail = null;
  let testName = null;

  for (const arg of args) {
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--send-all') {
      sendAll = true;
    } else if (arg.startsWith('--test=')) {
      testEmail = arg.slice('--test='.length).trim();
    } else if (arg.startsWith('--name=')) {
      testName = arg.slice('--name='.length).trim();
    }
  }

  return { dryRun, sendAll, testEmail, testName };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  const { dryRun, sendAll, testEmail, testName } = parseCliArgs(process.argv);

  if (!dryRun && !sendAll && !testEmail) {
    console.log(
      [
        'Uso seguro do disparo único PROSPERAKS v1.5.4:',
        '  node scripts/send-launch-email.mjs --dry-run',
        '  node scripts/send-launch-email.mjs --test=seu@email.com [--name=Nome]',
        '  node scripts/send-launch-email.mjs --send-all',
      ].join('\n'),
    );
    return;
  }

  loadDotEnvIfNeeded();

  const { PrismaClient } = require('@prisma/client');
  const nodemailer = require('nodemailer');
  const prisma = new PrismaClient();

  try {
    const smtpPort = Number(process.env.SMTP_PORT) || 587;
    const smtpFrom =
      process.env.SMTP_FROM || '"PROSPERAKS" <nao-responda@aksurim.com>';
    const { src: logoSrc, attachment: logoAttachment } =
      loadLogoDataUriOrAttachment();

    if (dryRun) {
      const users = await prisma.user.findMany({
        where: { isEmailVerified: true },
        orderBy: { createdAt: 'asc' },
        select: { id: true, name: true, email: true },
      });
      console.log(`[DRY-RUN] Total de destinatários verificados: ${users.length}`);
      for (const user of users) {
        console.log(
          `  - ${extractFirstName(user.name)} (${maskEmail(user.email)})`,
        );
      }
      return;
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'mail.aksurim.com',
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: process.env.SMTP_USER || 'nao-responda@aksurim.com',
        pass: process.env.SMTP_PASS,
      },
    });

    if (testEmail) {
      const existing = await prisma.user.findUnique({
        where: { email: testEmail },
        select: { name: true, email: true },
      });
      const firstName = extractFirstName(
        testName || existing?.name || 'Joannderson',
      );
      const { subject, html, text } = buildLaunchEmailContent({
        firstName,
        logoSrc,
      });

      await transporter.sendMail({
        from: smtpFrom,
        to: testEmail,
        subject,
        html,
        text,
        attachments: logoAttachment ? [logoAttachment] : [],
      });

      console.log(
        `[TESTE] E-mail enviado com sucesso para ${maskEmail(testEmail)} (saudação: "${firstName}").`,
      );
      return;
    }

    if (sendAll) {
      const users = await prisma.user.findMany({
        where: { isEmailVerified: true },
        orderBy: { createdAt: 'asc' },
        select: { id: true, name: true, email: true },
      });

      console.log(
        `[ENVIO ÚNICO] Iniciando disparo para ${users.length} usuário(s) verificado(s)...`,
      );

      let sent = 0;
      let failed = 0;

      for (const user of users) {
        const firstName = extractFirstName(user.name);
        const { subject, html, text } = buildLaunchEmailContent({
          firstName,
          logoSrc,
        });

        try {
          await transporter.sendMail({
            from: smtpFrom,
            to: user.email,
            subject,
            html,
            text,
            attachments: logoAttachment ? [logoAttachment] : [],
          });
          sent += 1;
          console.log(
            `  [OK ${sent}/${users.length}] ${firstName} (${maskEmail(user.email)})`,
          );
        } catch (err) {
          failed += 1;
          console.error(
            `  [ERRO] ${firstName} (${maskEmail(user.email)}): ${
              err instanceof Error ? err.message : String(err)
            }`,
          );
        }

        await sleep(1500);
      }

      console.log(
        `[CONCLUÍDO] Enviados: ${sent} | Falhas: ${failed} | Total: ${users.length}`,
      );
      if (failed > 0) {
        process.exitCode = 1;
      }
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(
    '[FATAL]',
    err instanceof Error ? err.message : String(err),
  );
  process.exit(1);
});
