// main.js — boot the site: build the app, route the four views by hash,
// and stage the screenshot views (?shot=cover|chart|budget|phone).
// When a staged view has fully rendered, window.__shotReady is set so the
// screenshot tool knows the frame is complete.

import { createApp } from './views.js';

const app = createApp();
const api = app.init();

const SHOT_VIEWS = {
  cover: 'summary',
  chart: 'charts',
  budget: 'budget',
  phone: 'summary',
};

function routeFromHash() {
  const hash = window.location.hash || '#/';
  const view = hash.replace(/^#\/?/, '').split('/')[0];
  const known = { '': 'summary', grafik: 'charts', anggaran: 'budget', transaksi: 'txns' };
  return known[view] ?? 'summary';
}

function applyShotParam() {
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (!shot) return false;
  const view = SHOT_VIEWS[shot];
  if (!view) return false;
  if (shot === 'phone') document.body.classList.add('shot-phone');
  app.setView(view);
  return true;
}

function showView(view) {
  app.setView(view);
  markReady();
}

function markReady() {
  // Let the canvases paint and the layout settle before signalling.
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      window.__shotReady = true;
    });
  });
}

window.addEventListener('hashchange', () => showView(routeFromHash()));
window.addEventListener('resize', () => api.renderAll());

// The staged shot wins over the hash; otherwise the hash decides.
if (!applyShotParam()) {
  showView(routeFromHash());
} else {
  markReady();
}
