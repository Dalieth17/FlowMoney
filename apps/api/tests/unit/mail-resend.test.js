const { test } = require('node:test');
const assert = require('node:assert/strict');
process.env.RESEND_API_KEY = 'test-only';
process.env.MAIL_FROM = 'FlowMoney <correo@example.test>';
process.env.NODE_ENV = 'test';
const mail = require('../../src/services/mailService');
const config = require('../../src/config');

test('entrega el enlace a Resend por HTTPS y propaga un rechazo del proveedor', async (t) => {
  assert.equal(config.mail.enabled, true);
  const link = 'https://flowmoney.example/recover.html#token=test';
  const send = t.mock.method(globalThis, 'fetch', async () => new Response('{"id":"test"}', { status: 200 }));
  await mail.sendPasswordReset('persona@example.test', link);
  const [url, options] = send.mock.calls[0].arguments;
  assert.equal(url, 'https://api.resend.com/emails');
  assert.equal(options.method, 'POST');
  assert.equal(options.headers.Authorization, 'Bearer test-only');
  const message = JSON.parse(options.body);
  assert.equal(message.from, process.env.MAIL_FROM);
  assert.equal(message.to, 'persona@example.test');
  assert.ok(message.text.includes(link));
  send.mock.mockImplementation(async () => new Response('rejected', { status: 403 }));
  await assert.rejects(mail.sendPasswordReset(message.to, link), /403/);
});
