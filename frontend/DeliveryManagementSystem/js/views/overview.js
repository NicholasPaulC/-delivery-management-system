'use strict';

/** @fileoverview Draws the Overview (dashboard) page. */

/** Renders the dashboard metrics, recent deliveries and team panel. */
function renderOverview() {
  const jobs = system.requests;
  const active = jobs.filter((r) => !r.isClosed()).length;
  const delivered = jobs.filter((r) => r.status === 'delivered').length;
  const revenue = jobs.reduce(
    (sum, r) => sum + (r.payment ? Number(r.payment.amount) : 0),
    0,
  );
  $('#overviewMetrics').innerHTML =
    statCard('Total requests', jobs.length, 'All registered deliveries', '▤', 'blue') +
    statCard('Active deliveries', active, 'Currently in the workflow', '↗', 'orange') +
    statCard('Delivered', delivered, 'Successfully completed', '✓', 'green') +
    statCard('Revenue collected', money(revenue), 'Confirmed payments', '$', 'purple');

  $('#recentDeliveries').innerHTML = jobs
    .slice(0, 5)
    .map((r) => `
      <div class="delivery-row">
        <div class="parcel-symbol">▣</div>
        <div class="delivery-name">
          <div class="delivery-primary">
            ${esc(system.customer(r.customerId)?.name || 'Customer')}
          </div>
          <div class="delivery-secondary">
            ${esc(r.pickupAddress)} → ${esc(r.deliveryAddress)}
          </div>
        </div>
        <div class="delivery-ref">${esc(r.id)}</div>
        ${badge(r.status)}
      </div>`)
    .join('') || '<div class="empty-state">No delivery requests yet.</div>';

  $('#teamOverview').innerHTML = system.staff
    .filter((s) => s.active)
    .slice(0, 4)
    .map((s) => {
      const jobsNow = jobs.filter(
        (r) => r.staffId === s.id && BUSY_STATUSES.includes(r.status),
      ).length;
      const on = s.availability.available;
      return `
        <div class="team-person">
          <div class="person-avatar">${esc(initials(s.name))}</div>
          <div class="person-desc">
            <strong>${esc(s.name)}</strong>
            <small>${jobsNow} active ${jobsNow === 1 ? 'delivery' : 'deliveries'}</small>
          </div>
          <span class="availability-pill ${on ? '' : 'off'}">
            ${on ? 'Available' : 'Unavailable'}
          </span>
        </div>`;
    })
    .join('') || '<div class="empty-state">No active staff.</div>';
}
