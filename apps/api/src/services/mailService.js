const nodemailer = require('nodemailer');
const config = require('../config');
let transport;

async function sendPasswordReset(email, link) {
  const message = {
    from: config.mail.from,
    to: email,
    subject: 'FlowMoney · Recupera tu contraseña',
    text: `Recibimos una solicitud para cambiar tu contraseña de FlowMoney.\n\nAbre este enlace:\n${link}\n\nEl enlace caduca en 30 minutos y solo puede usarse una vez.\nSi no hiciste esta solicitud, puedes ignorar este correo.`,
  };
  if (config.mail.resendApiKey) {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.mail.resendApiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(message),
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`El proveedor de correo respondió con HTTP ${response.status}`);
    return;
  }
  transport ??= nodemailer.createTransport({
    host: config.mail.host,
    port: config.mail.port,
    secure: config.mail.secure,
    requireTLS: config.isProduction,
    auth: config.mail.user ? { user: config.mail.user, pass: config.mail.password } : undefined,
    pool: true,
    maxConnections: 2,
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 10000,
  });
  await transport.sendMail({
    ...message,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
}
const close = () => transport?.close();
module.exports = { sendPasswordReset, close };
