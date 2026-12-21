/**
 * POST /api/verify-login  { token }
 * Checks a signed login token and returns the email it belongs to.
 * Environment: MAGIC_LINK_SECRET.
 */
'use strict';

const { verifyMagicToken } = require('../lib/magic-token');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Use POST.' });
    return;
  }

  const secret = process.env.MAGIC_LINK_SECRET;
  if (!secret) {
    res.status(500).json({ ok: false, error: 'Email login is not configured on the server.' });
    return;
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const token = typeof body.token === 'string' ? body.token : '';
  const result = verifyMagicToken(token, secret);

  if (!result.ok) {
    res.status(400).json({ ok: false, error: result.error });
    return;
  }

  res.status(200).json({ ok: true, email: result.email });
};
