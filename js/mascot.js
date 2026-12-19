/**
 * Budget Handler — Goku Mascot
 * Shows a short funny comment on the landing page only.
 * Text only, no sound. It never changes app data.
 */
(function (global) {
  'use strict';

  var MESSAGES = {
    landing: [
      "Hi! I'm Goku. I guard your wallet and bite overspending.",
      'Your money stays in this browser. So do I. Rent-free.',
      'No sign up, no passwords. Even I do not know your birthday.',
      'Scroll down for the tour. I will wait here and look cute.'
    ]
  };

  var ROTATE_MS = 11000;
  var CHECK_MS = 500;

  var els = {};
  var currentContext = '';
  var currentIndex = 0;
  var hopTimer = null;

  function isOnLanding() {
    return document.body.classList.contains('is-landing');
  }

  function getList() {
    return MESSAGES.landing;
  }

  function showMessage(text, animate) {
    if (!els.text || els.text.textContent === text && !animate) return;
    els.text.textContent = text;
    if (!animate) return;

    els.bubble.classList.remove('is-swap');
    void els.bubble.offsetWidth;
    els.bubble.classList.add('is-swap');

    els.root.classList.remove('is-talking');
    void els.root.offsetWidth;
    els.root.classList.add('is-talking');
    global.clearTimeout(hopTimer);
    hopTimer = global.setTimeout(function () {
      els.root.classList.remove('is-talking');
    }, 660);
  }

  function showCurrent(animate) {
    var list = getList();
    currentIndex = ((currentIndex % list.length) + list.length) % list.length;
    showMessage(list[currentIndex], animate);
  }

  function nextMessage() {
    currentIndex = (currentIndex + 1) % getList().length;
    showCurrent(true);
  }

  function startContext() {
    currentContext = 'landing';
    currentIndex = Math.floor(Math.random() * getList().length);
    showCurrent(true);
  }

  function sync() {
    if (!els.root) return;
    // Goku lives on the landing page only.
    var hidden = !isOnLanding();
    els.root.classList.toggle('is-hidden', hidden);
    if (hidden) return;

    if (currentContext !== 'landing') {
      startContext();
    }
  }

  function init() {
    els.root = document.getElementById('mascot');
    els.bubble = document.getElementById('mascot-bubble');
    els.text = document.getElementById('mascot-text');
    els.btn = document.getElementById('mascot-btn');
    if (!els.root || !els.bubble || !els.text || !els.btn) return;

    els.btn.addEventListener('click', nextMessage);

    sync();

    global.setInterval(sync, CHECK_MS);
    global.setInterval(function () {
      if (document.hidden || !isOnLanding()) return;
      nextMessage();
    }, ROTATE_MS);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
