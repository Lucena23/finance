"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getVerificationErrorHtml = exports.getVerificationSuccessHtml = exports.getWelcomeEmailHtml = exports.getLogoCidAttachment = void 0;
const logo_data_1 = require("./logo-data");
const getLogoCidAttachment = () => ({
    filename: 'logo-full.png',
    content: logo_data_1.LOGO_FULL_BASE64,
    encoding: 'base64',
    cid: 'aksurim-logo',
});
exports.getLogoCidAttachment = getLogoCidAttachment;
const getWelcomeEmailHtml = (name, verifyLink, _frontendUrl) => `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: 'Montserrat', 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #11161A; margin: 0; padding: 0; color: #FFFFFF; }
    .container { max-width: 600px; margin: 0 auto; background-color: #171F26; border: 1px solid #164654; padding: 40px; border-radius: 10px; margin-top: 40px; margin-bottom: 40px; }
    .header { text-align: center; margin-bottom: 40px; }
    .logo { height: 62px; max-width: 100%; width: auto; }
    .content { font-size: 16px; line-height: 1.6; color: #D1D5DB; }
    .title { color: #FFFFFF; font-size: 24px; font-weight: bold; margin-bottom: 20px; }
    .button-container { text-align: center; margin: 40px 0; }
    .button { background-color: #06777F; color: #FFFFFF; text-decoration: none; padding: 14px 32px; border-radius: 6px; font-weight: bold; font-size: 16px; display: inline-block; }
    .footer { text-align: center; font-size: 12px; color: #9CA3AF; margin-top: 40px; border-top: 1px solid #164654; padding-top: 20px; }
    .highlight { color: #DAF043; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <img src="cid:aksurim-logo" alt="PROSPERAKS — Organize hoje. Prospere sempre!" class="logo" style="height: 62px; max-width: 100%; width: auto; display: inline-block;" />
    </div>
    <div class="content">
      <div class="title">Olá, ${name}!</div>
      <p>Obrigado por criar sua conta no <span class="highlight">PROSPERAKS</span>. Organize hoje. Prospere sempre!</p>
      <p>Para garantir a segurança da sua conta e liberar seu acesso completo à plataforma, precisamos que você confirme este endereço de e-mail.</p>
      
      <div class="button-container">
        <a href="${verifyLink}" class="button" style="color: #FFFFFF !important;">Confirmar meu E-mail</a>
      </div>
      
      <p style="font-size: 14px; color: #9CA3AF;">
        Se o botão acima não funcionar, copie e cole o link abaixo no seu navegador:<br>
        <a href="${verifyLink}" style="color: #06777F; word-break: break-all;">${verifyLink}</a>
      </p>
    </div>
    <div class="footer">
      Este é um e-mail automático enviado pelo PROSPERAKS.<br>
      © ${new Date().getFullYear()} PROSPERAKS — by Aksurim Software. Todos os direitos reservados.
    </div>
  </div>
</body>
</html>
`;
exports.getWelcomeEmailHtml = getWelcomeEmailHtml;
const getVerificationSuccessHtml = (frontendUrl) => `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>E-mail Verificado | PROSPERAKS</title>
  <style>
    body { font-family: 'Montserrat', 'Helvetica Neue', sans-serif; background-color: #11161A; margin: 0; padding: 0; display: flex; justify-content: center; align-items: center; height: 100vh; color: #FFFFFF; }
    .card { background-color: #171F26; border: 1px solid #164654; padding: 50px 40px; border-radius: 12px; box-shadow: 0 10px 30px rgba(0,0,0,0.5); text-align: center; max-width: 480px; width: 100%; border-top: 4px solid #DAF043; }
    .logo { height: 62px; max-width: 100%; width: auto; margin-bottom: 30px; display: inline-block; }
    .icon { width: 64px; height: 64px; background-color: rgba(6, 119, 127, 0.15); color: #06777F; border-radius: 50%; display: flex; justify-content: center; align-items: center; margin: 0 auto 24px auto; }
    .icon svg { width: 32px; height: 32px; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; fill: none; }
    h1 { margin: 0 0 16px 0; font-size: 24px; color: #FFFFFF; font-weight: 600; }
    p { margin: 0 0 32px 0; color: #9CA3AF; line-height: 1.6; font-size: 15px; }
    .btn { background-color: #06777F; color: #FFFFFF; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 600; font-size: 15px; display: inline-block; transition: background-color 0.2s; border: none; cursor: pointer; }
    .btn:hover { background-color: #055e64; }
  </style>
</head>
<body>
  <div class="card">
    <img src="data:image/png;base64,${logo_data_1.LOGO_FULL_BASE64}" alt="PROSPERAKS — Organize hoje. Prospere sempre!" class="logo" style="height: 62px; max-width: 100%; width: auto; margin-bottom: 30px; display: inline-block;" />
    
    <div class="icon">
      <svg viewBox="0 0 24 24">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
        <polyline points="22 4 12 14.01 9 11.01"></polyline>
      </svg>
    </div>
    
    <h1>E-mail Verificado com Sucesso!</h1>
    <p>Parabéns! Sua conta no PROSPERAKS foi totalmente ativada. Você já pode fechar esta tela e acessar seu painel.</p>
    
    <a href="${frontendUrl}" class="btn">Acessar a Plataforma</a>
  </div>
</body>
</html>
`;
exports.getVerificationSuccessHtml = getVerificationSuccessHtml;
const getVerificationErrorHtml = (frontendUrl) => `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Link de Verificação | PROSPERAKS</title>
  <style>
    body { font-family: 'Montserrat', 'Helvetica Neue', sans-serif; background-color: #11161A; margin: 0; padding: 16px; display: flex; justify-content: center; align-items: center; min-height: 100vh; color: #FFFFFF; }
    .card { background-color: #171F26; border: 1px solid #164654; padding: 48px 36px; border-radius: 12px; box-shadow: 0 10px 30px rgba(0,0,0,0.5); text-align: center; max-width: 480px; width: 100%; border-top: 4px solid #F59E0B; }
    .logo { height: 62px; max-width: 100%; width: auto; margin-bottom: 28px; display: inline-block; }
    .icon { width: 64px; height: 64px; background-color: rgba(245, 158, 11, 0.15); color: #F59E0B; border-radius: 50%; display: flex; justify-content: center; align-items: center; margin: 0 auto 24px auto; }
    .icon svg { width: 32px; height: 32px; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; fill: none; }
    h1 { margin: 0 0 14px 0; font-size: 22px; color: #FFFFFF; font-weight: 600; }
    p { margin: 0 0 28px 0; color: #9CA3AF; line-height: 1.6; font-size: 14px; }
    .btn { background-color: #DAF043; color: #0A262E; text-decoration: none; padding: 12px 28px; border-radius: 6px; font-weight: 700; font-size: 15px; display: inline-block; }
  </style>
</head>
<body>
  <div class="card">
    <img src="data:image/png;base64,${logo_data_1.LOGO_FULL_BASE64}" alt="PROSPERAKS — Organize hoje. Prospere sempre!" class="logo" style="height: 62px; max-width: 100%; width: auto; margin-bottom: 28px; display: inline-block;" />
    
    <div class="icon">
      <svg viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="12" y1="8" x2="12" y2="12"></line>
        <line x1="12" y1="16" x2="12.01" y2="16"></line>
      </svg>
    </div>
    
    <h1>Link expirado ou já utilizado</h1>
    <p>Este link de confirmação não é mais válido ou já foi usado anteriormente. Se sua conta já foi confirmada, basta entrar normalmente no sistema ou solicitar um novo link após o login.</p>
    
    <a href="${frontendUrl}/login" class="btn">Ir para o Login</a>
  </div>
</body>
</html>
`;
exports.getVerificationErrorHtml = getVerificationErrorHtml;
//# sourceMappingURL=email-templates.js.map