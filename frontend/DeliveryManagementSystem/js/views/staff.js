'use strict';

/** @fileoverview Draws the Delivery staff page (one card per staff member). */

/** Renders a card for every staff member, current staff first. */
/** Renders staff members retrieved from the FastAPI backend. */
async function renderStaff() {
  const staffGrid = $('#staffGrid');

  if (!staffGrid) return;

  staffGrid.innerHTML =
    '<div class="empty-state">Loading delivery staff...</div>';

  try {
    // Fetch staff records from PostgreSQL
    const response = await apiService.getStaff();
    const staff = response.staff || [];

    // Display available staff first
    const sorted = [...staff].sort(
      (a, b) => Number(b.is_available) - Number(a.is_available)
    );

    staffGrid.innerHTML = sorted.map((s) => `
      <div class="staff-card">
        <div class="staff-card-top">
          <div class="person-avatar">${esc(initials(s.name))}</div>
          <div>
            <strong>${esc(s.name)}</strong>
            <small>${esc(s.role)} · ${esc(s.phone || 'No phone')}</small>
          </div>
        </div>

        <div class="staff-detail-row">
          <span>Status</span>
          <span class="availability-pill ${s.is_available ? 'on' : 'off'}">
            ${s.is_available ? 'Available' : 'Unavailable'}
          </span>
        </div>

        <div class="staff-detail-row">
          <span>Email</span>
          <span>${esc(s.email)}</span>
        </div>

        <div class="staff-actions">
          <button
            class="secondary-btn"
            data-action="toggle-availability"
            data-id="${s.id}">
            ${s.is_available ? 'Mark unavailable' : 'Mark available'}
          </button>

          <button
            class="secondary-btn danger-btn"
            data-action="remove-staff"
            data-id="${s.id}">
            Remove
          </button>
        </div>
      </div>
    `).join('') ||
      '<div class="empty-state">No delivery staff yet. Add your first staff member.</div>';

  } catch (error) {
    console.error('Failed to load staff:', error);

    staffGrid.innerHTML =
      '<div class="empty-state">Failed to load staff from backend.</div>';
  }
}

/**
 * @param {!DeliveryStaff} s Staff member.
 * @return {string} HTML card showing status, workload and actions.
 */
function staffCard(s) {
  const jobs = system.requests.filter((r) => r.staffId === s.id);
  const current = jobs.find((r) => BUSY_STATUSES.includes(r.status));
  const delivered = jobs.filter((r) => r.status === 'delivered').length;
  const on = s.availability.available;
  let label = on ? 'Available' : 'Unavailable';
  if (on && current) label = 'On a delivery';
  let pill = `<span class="availability-pill ${on && !current ? '' : 'off'}">${label}</span>`;
  let actions = `
    <div class="staff-actions">
      <button class="secondary-btn" data-action="toggle-availability"
          data-id="${esc(s.id)}">${on ? 'Mark unavailable' : 'Mark available'}</button>
      <button class="secondary-btn danger-btn" data-action="remove-staff"
          data-id="${esc(s.id)}">Remove</button>
    </div>`;
  if (!s.active) {
    pill = '<span class="availability-pill off">Left business</span>';
    actions = '';
  }
  return `
    <div class="staff-card ${s.active ? '' : 'inactive'}">
      <div class="staff-card-top">
        <div class="person-avatar">${esc(initials(s.name))}</div>
        <div>
          <strong>${esc(s.name)}</strong>
          <small>${esc(s.id)} · ${esc(s.phone)}</small>
        </div>
      </div>
      <div class="staff-card-data"><span>Status</span>${pill}</div>
      <div class="staff-card-data">
        <span>Current job</span>
        <strong>${current ? esc(current.id) : 'None'}</strong>
      </div>
      <div class="staff-card-data">
        <span>Completed deliveries</span><strong>${delivered}</strong>
      </div>
      ${actions}
    </div>`;
}
