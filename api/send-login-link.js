/**
 * POST /api/send-login-link  { email }
 * Creates a signed one-time login token and emails it via Resend.
 * Environment: RESEND_API_KEY, MAGIC_LINK_SECRET, optional MAIL_FROM, SITE_URL.
 */
'use strict';

const { createMagicToken, isValidEmail } = require('../lib/magic-token');

const RESEND_ENDPOINT = 'https://api.resend.com/emails';

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Use POST.' });
    return;
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!isValidEmail(email)) {
    res.status(400).json({ ok: false, error: 'Enter a valid email address.' });
    return;
  }

  const apiKey = process.env.RESEND_API_KEY;
  const secret = process.env.MAGIC_LINK_SECRET;
  if (!apiKey || !secret) {
    res.status(500).json({ ok: false, error: 'Email login is not configured on the server.' });
    return;
  }

  let token;
  try {
    token = createMagicToken(email, secret);
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
    return;
  }

  const origin = process.env.SITE_URL || ('https://' + (req.headers.host || ''));
  const loginUrl = origin + '/?magic=' + encodeURIComponent(token);
  const from = process.env.MAIL_FROM || 'Budget Handler <onboarding@resend.dev>';

  const text =
    'Sign in to Budget Handler\n\n' +
    'Open this link to sign in: ' + loginUrl + '\n\n' +
    'The link expires in 15 minutes and can only be used once.\n' +
    'If you did not ask for this, ignore this email.';

  let response;
  try {
    response = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: from,
        to: [email],
        subject: 'Your Budget Handler login link',
        text: text
      })
    });
  } catch (err) {
    res.status(502).json({ ok: false, error: 'Could not reach the email service.' });
    return;
  }

  if (!response.ok) {
    let detail = '';
    try {
      const data = await response.json();
      detail = data && data.message ? ' ' + data.message : '';
    } catch (err) {
      // Keep the generic message when the error body is not JSON.
    }
    res.status(502).json({ ok: false, error: 'The email service rejected the message.' + detail });
    return;
  }

  res.status(200).json({ ok: true });
};
