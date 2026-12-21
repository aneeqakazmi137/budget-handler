/**
 * Budget Handler - Email login link (magic link) client helpers.
 * Talks to the Vercel functions in /api and reads the token from the URL.
 */
(function (BudgetHandler) {
  'use strict';

  async function postJson(url, payload) {
    let response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch (err) {
      return { ok: false, error: 'Email login needs the deployed site (or vercel dev).' };
    }

    let data = null;
    try {
      data = await response.json();
    } catch (err) {
      // Non-JSON answer, usually the static server's 404 page.
    }

    if (response.status === 404) {
      return { ok: false, error: 'Email login needs the deployed site (or vercel dev).' };
    }
    if (!response.ok || !data || data.ok !== true) {
      return { ok: false, error: (data && data.error) || 'Email login is unavailable right now.' };
    }
    return data;
  }

  const MagicLink = {
    requestLoginLink(email) {
      return postJson('/api/send-login-link', { email: email });
    },

    verifyLoginToken(token) {
      return postJson('/api/verify-login', { token: token });
    },

    /**
     * Reads ?magic=... from the address bar and removes it so a refresh
     * does not replay the token.
     */
    takeTokenFromUrl() {
      try {
        const url = new URL(window.location.href);
        const token = url.searchParams.get('magic');
        if (!token) return '';
        url.searchParams.delete('magic');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
        return token;
      } catch (err) {
        return '';
      }
    }
  };

  BudgetHandler.MagicLink = MagicLink;
})(window.BudgetHandler = window.BudgetHandler || {});
