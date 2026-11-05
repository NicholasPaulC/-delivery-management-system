'use strict';

/**
 * @fileoverview Application bootstrap. Runs once after every other script
 * has loaded:
 *   1. builds the page templates,
 *   2. obtains the DeliveryManagementSystem singleton (which loads the
 *      DataStore and creates OfficeStaff, DeliveryScheduler and
 *      DeliveryStatistics),
 *   3. connects the user interface events,
 *   4. draws the first page.
 */

$('#pageContainer').innerHTML = Object.keys(PAGES)
  .map((name) => window.DMSPageTemplates[name])
  .join('');

/** The single system instance used by every view and controller. */
const system = DeliveryManagementSystem.getInstance();

document.addEventListener('click', (event) => {
  const target = /** @type {!HTMLElement} */ (event.target);
  const nav = /** @type {?HTMLElement} */ (target.closest('[data-page], [data-go]'));
  if (nav) {
    showPage(nav.dataset.page || nav.dataset.go);
    return;
  }
  const action = /** @type {?HTMLElement} */ (target.closest('[data-action]'));
  if (action) handleAction(action.dataset.action, action.dataset.id);
});

document.addEventListener('submit', submitActiveForm);

$('#modalClose').addEventListener('click', closeModal);
$('#modalOverlay').addEventListener('click', (event) => {
  if (/** @type {!HTMLElement} */ (event.target).id === 'modalOverlay') {
    closeModal();
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !$('#modalOverlay').hidden) closeModal();
});

$('#requestSearch').addEventListener('input', renderRequests);
$('#requestStatusFilter').addEventListener('change', renderRequests);
$('#statsPeriod').addEventListener('change', renderAnalytics);
$('#statsStaff').addEventListener('change', renderAnalytics);

$('#resetDemo').addEventListener('click', () => {
  if (confirmed('Reset all saved changes and restore the example data?')) {
    DeliveryManagementSystem.resetDemo();
    showPage('overview');
    toast('Example data restored.');
  }
});

async function render() {
  await updateDeliveryCount();

  renderOverview();
  renderRequests();
  renderStaff();
  await renderAnalytics();
}

async function updateDeliveryCount() {
  try {
    const response = await apiService.getDeliveries();
    const deliveries = response.deliveries || [];

    const navCount = $('#navRequestsCount');

    if (navCount) {
      navCount.textContent = String(deliveries.length);
    }
  } catch (error) {
    console.error('Failed to update delivery count:', error);
  }
}

render();