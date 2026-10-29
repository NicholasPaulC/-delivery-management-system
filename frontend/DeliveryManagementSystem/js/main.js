'use strict';
document.addEventListener('click', e => {
    const nav = e.target.closest('[data-page]');
    if (nav)
        return showPage(nav.dataset.page);
    const go = e.target.closest('[data-go]');
    if (go)
        return showPage(go.dataset.go);
    const action = e.target.closest('[data-action]');
    if (action)
        return doAction(action.dataset.action, action.dataset.id);
});
document.addEventListener('submit', submitActiveForm);
$('#modalClose').addEventListener('click', closeModal);
$('#modalOverlay').addEventListener('click', e => { if (e.target.id === 'modalOverlay')
    closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modalOverlay').hidden)
    closeModal(); });
$('#requestSearch').addEventListener('input', renderRequests);
$('#requestStatusFilter').addEventListener('change', renderRequests);
$('#resetDemo').addEventListener('click', () => { if (confirm('Reset all locally stored changes and restore example data?')) {
    clearSavedData();
    system = new DeliveryManagementSystem();
    showPage('overview');
    toast('Example data restored.');
} });
render();
