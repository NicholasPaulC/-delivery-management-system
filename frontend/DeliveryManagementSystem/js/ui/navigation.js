'use strict';

/**
 * @fileoverview Page switching and small shared UI pieces (toast messages,
 * status badges and metric cards).
 */

/** Pages in the order they appear in the sidebar, with breadcrumb names. */
const PAGES = Object.freeze({
  overview: 'Overview',
  requests: 'Delivery requests',
  staff: 'Delivery staff',
  analytics: 'Analytics',
});

let currentPage = 'overview';
let toastTimer;

/**
 * Shows a short message at the bottom of the screen.
 * @param {string} text Message.
 */
function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3500);
}

/**
 * @param {string} label Card title.
 * @param {string|number} value Big number.
 * @param {string} foot Small caption.
 * @param {string} icon Icon character.
 * @param {string} color Colour class (blue, orange, green, purple).
 * @return {string} HTML for a metric card.
 */
function statCard(label, value, foot, icon, color) {
  return `
    <div class="metric-card">
      <div class="metric-top">
        <span class="metric-label">${label}</span>
        <span class="metric-icon ${color}">${icon}</span>
      </div>
      <div class="metric-number">${value}</div>
      <div class="metric-foot">${foot}</div>
    </div>`;
}

/**
 * @param {string} status Request status.
 * @return {string} HTML for a coloured status badge.
 */
function badge(status) {
  return `<span class="status-badge status-${esc(status)}">` +
    `${esc(STATUS_NAME[status] || status)}</span>`;
}

/**
 * Switches to another page and redraws it.
 * @param {string} page Key of PAGES.
 */
function showPage(page) {
  if (!PAGES[page]) return;
  currentPage = page;
  document.querySelectorAll('.page').forEach((el) =>
    el.classList.toggle('active', el.id === `page-${page}`));
  document.querySelectorAll('.nav-item').forEach((el) =>
    el.classList.toggle('active', el.getAttribute('data-page') === page));
  $('#crumbPage').textContent = PAGES[page];
  render();
}

/** Redraws every page from the current system data. */
function render() {
  $('#navRequestCount').textContent = String(
    system.requests.filter((r) => !r.isClosed()).length,
  );
  renderOverview();
  renderRequests();
  renderStaff();
  renderAnalytics();
}
