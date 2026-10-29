'use strict';
const pageContainer = document.querySelector('#pageContainer');
pageContainer.innerHTML = ['overview', 'requests', 'staff', 'analytics']
    .map(name => window.DMSPageTemplates[name]).join('');
let system;
{
    const stored = loadSavedData();
    system = new DeliveryManagementSystem(stored && Array.isArray(stored.requests) ? stored : null);
}
let currentPage = 'overview';
let toastTimer;
function toast(text) { const el = $('#toast'); el.textContent = text; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 3300); }
function statCard(label, value, foot, icon, color) { return `<div class="metric-card">
          <div class="metric-top">
          <span class="metric-label">${label}</span>
          <span class="metric-icon ${color}">${icon}</span>
          </div>
          <div class="metric-number">${value}</div>
          <div class="metric-foot">${foot}</div>
          </div>`; }
function badge(status) { return `<span class="status-badge status-${status}">${STATUS_NAME[status] || status}</span>`; }
function showPage(page) { currentPage = page; document.querySelectorAll('.page').forEach(e => e.classList.toggle('active', e.id === `page-${page}`)); document.querySelectorAll('.nav-item').forEach(e => e.classList.toggle('active', e.dataset.page === page)); $('#crumbPage').textContent = { overview: 'Overview', requests: 'Delivery requests', staff: 'Delivery staff', analytics: 'Analytics' }[page]; render(); }
function render() { $('#navRequestCount').textContent = system.requests.filter(r => r.status !== 'delivered').length; renderOverview(); renderRequests(); }
