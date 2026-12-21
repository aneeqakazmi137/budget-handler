/**
 * Budget Handler - one-time email login tokens.
 * Signed (HMAC-SHA256) tokens shared by the Vercel functions.
 * CommonJS so the Node functions and plain Node tests can require it.
 */
'use strict';

const crypto = require('node:crypto');

const MAGIC_TOKEN_TTL_MS = 15 * 60 * 1000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function base64UrlEncode(buffer) {
  return Buffer.from(buffer).toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function sign(payloadEncoded, secret) {
  return base64UrlEncode(
    crypto.createHmac('sha256', secret).update(payloadEncoded).digest()
  );
}

function isValidEmail(email) {
  return typeof email === 'string' && email.length <= 254 && EMAIL_PATTERN.test(email);
}

function createMagicToken(email, secret, now) {
  if (!isValidEmail(email)) throw new Error('A valid email address is required.');
  if (typeof secret !== 'string' || secret.length < 16) {
    throw new Error('MAGIC_LINK_SECRET must be at least 16 characters.');
  }
  const issuedAt = typeof now === 'number' ? now : Date.now();
  const payload = {
    email: email.trim().toLowerCase(),
    exp: issuedAt + MAGIC_TOKEN_TTL_MS,
    nonce: crypto.randomBytes(12).toString('hex')
  };
  const payloadEncoded = base64UrlEncode(JSON.stringify(payload));
  return payloadEncoded + '.' + sign(payloadEncoded, secret);
}

function verifyMagicToken(token, secret, now) {
  if (typeof token !== 'string' || !token.includes('.')) {
    return { ok: false, error: 'The login link is malformed.' };
  }
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { ok: false, error: 'The login link is malformed.' };
  }
  const expected = sign(parts[0], secret);
  const given = Buffer.from(parts[1]);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length || !crypto.timingSafeEqual(given, wanted)) {
    return { ok: false, error: 'The login link is invalid.' };
  }
  let payload;
  try {
    payload = JSON.parse(Buffer.from(parts[0], 'base64').toString('utf8'));
  } catch (err) {
    return { ok: false, error: 'The login link is invalid.' };
  }
  if (!isValidEmail(payload.email)) {
    return { ok: false, error: 'The login link is invalid.' };
  }
  const currentTime = typeof now === 'number' ? now : Date.now();
  if (typeof payload.exp !== 'number' || payload.exp < currentTime) {
    return { ok: false, error: 'The login link has expired. Request a new one.' };
  }
  return { ok: true, email: payload.email };
}

module.exports = {
  MAGIC_TOKEN_TTL_MS,
  isValidEmail,
  createMagicToken,
  verifyMagicToken
};
