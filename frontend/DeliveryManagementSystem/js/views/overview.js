'use strict';
function renderOverview() {
    const jobs = system.requests;
    const s = { total: jobs.length, active: jobs.filter(r => r.status !== 'delivered').length, delivered: jobs.filter(r => r.status === 'delivered').length, revenue: jobs.reduce((n, r) => n + (r.payment ? Number(r.payment.amount) || 0 : 0), 0) };
    $('#overviewMetrics').innerHTML = statCard('Total requests', s.total, 'All registered deliveries', '▤', 'blue') + statCard('Active deliveries', s.active, 'Currently in the workflow', '↗', 'orange') + statCard('Delivered', s.delivered, 'Successfully completed', '✓', 'green') + statCard('Revenue collected', money(s.revenue), 'Confirmed delivery payments', '$', 'purple');
    $('#recentDeliveries').innerHTML = system.requests.slice(0, 5).map(r => `<div class="delivery-row">
          <div class="parcel-symbol">▣</div>
          <div class="delivery-name">
          <div class="delivery-primary">${esc(system.customer(r.customerId)?.name || 'Customer')}</div>
          <div class="delivery-secondary">${esc(r.pickupAddress)} → ${esc(r.deliveryAddress)}</div>
          </div>
          <div class="delivery-ref">${esc(r.id)}</div>${badge(r.status)}</div>`).join('') || '<div class="empty-state">No delivery requests yet.</div>';
    $('#teamOverview').innerHTML = system.staff.filter(s => s.active).slice(0, 4).map(s => `<div class="team-person">
          <div class="person-avatar">${esc(initials(s.name))}</div>
          <div class="person-desc">
          <strong>${esc(s.name)}</strong>
          <small>${system.requests.filter(r => r.staffId === s.id && ['assigned', 'picked_up'].includes(r.status)).length} active deliveries</small>
          </div>
          <span class="availability-pill ${s.availability.available ? '' : 'off'}">${s.availability.available ? 'Available' : 'Unavailable'}</span>
          </div>`).join('') || '<div class="empty-state">No active staff.</div>';
}
