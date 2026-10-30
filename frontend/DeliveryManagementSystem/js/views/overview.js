'use strict';
/** @fileoverview Draws the Overview dashboard from the  API. */

async function renderOverview() {
  try {
    // Fetch live summary metrics and lists from the backend API
    const summary = await apiService.getDashboardSummary();
    const deliveriesRes = await apiService.getDeliveries();
    const staffRes = await apiService.getStaff();

    const jobs = deliveriesRes.deliveries || [];
    const staffList = staffRes.staff || [];

    // Render metrics cards using real database stats
    $('#overviewMetrics').innerHTML =
      statCard('Total requests', summary.total_deliveries, 'All registered deliveries', '', 'blue') +
      statCard('Pending deliveries', summary.pending_deliveries, 'Awaiting processing', '', 'orange') +
      statCard('Delivered', summary.completed_deliveries, 'Successfully completed', '', 'green') +
      statCard('Revenue collected', money(summary.total_payments_collected), 'Confirmed payments', '$', 'purple');

    // Render recent deliveries list from database records
    $('#recentDeliveries').innerHTML = jobs
      .slice(0, 5)
      .map((r) => `
        <div class="delivery-row">
          <div class="parcel-symbol">📦</div>
          <div class="delivery-name">
            <div class="delivery-primary">
              ${esc(r.customer_name || 'Customer')}
            </div>
            <div class="delivery-secondary">
              ${esc(r.delivery_address)}
            </div>
          </div>
          <div class="delivery-ref">#${esc(r.id)}</div>
          ${badge(r.status)}
        </div>
      `)
      .join('') || '<div class="empty-state">No delivery requests yet.</div>';

    // Render team overview panel from database staff records
    $('#teamOverview').innerHTML = staffList
      .slice(0, 4)
      .map((s) => {
        const on = s.is_available;
        return `
          <div class="team-person">
            <div class="person-avatar">${esc(initials(s.name))}</div>
            <div class="person-desc">
              <strong>${esc(s.name)}</strong>
              <small>${esc(s.role)}</small>
            </div>
            <span class="availability-pill ${on ? 'on' : 'off'}">
              ${on ? 'Available' : 'Unavailable'}
            </span>
          </div>
        `;
      })
      .join('') || '<div class="empty-state">No active staff.</div>';

  } catch (error) {
    console.error("Failed to load overview data from backend:", error);
    $('#overviewMetrics').innerHTML = '<div class="empty-state error">Failed to connect to backend server. Make sure FastAPI is running.</div>';
  }
}