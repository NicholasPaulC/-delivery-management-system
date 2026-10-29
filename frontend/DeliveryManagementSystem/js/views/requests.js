'use strict';

/** @fileoverview Draws the Delivery requests table with search and filter. */

/** Renders the requests that match the search box and status filter. */
function renderRequests() {
  const search = ($('#requestSearch').value || '').trim().toLowerCase();
  const status = $('#requestStatusFilter').value;
  const matched = system.requests.filter((r) => {
    const customer = system.customer(r.customerId);
    const text = [r.id, customer?.name, r.pickupAddress, r.deliveryAddress];
    return (status === 'all' || r.status === status) &&
      text.some((value) => (value || '').toLowerCase().includes(search));
  });
  $('#requestsBody').innerHTML = matched
    .map((r) => {
      const customer = system.customer(r.customerId);
      return `
        <tr>
          <td><strong>${esc(r.id)}</strong><small>${displayDate(r.createdAt)}</small></td>
          <td><strong>${esc(customer?.name)}</strong><small>${esc(customer?.phone)}</small></td>
          <td>
            <strong>${esc(r.pickupAddress)}</strong>
            <small>To ${esc(r.deliveryAddress)}</small>
          </td>
          <td>${badge(r.status)}</td>
          <td>${esc(system.worker(r.staffId)?.name || 'Not assigned')}</td>
          <td>
            <button class="table-action" data-action="view-request"
                data-id="${esc(r.id)}">View details</button>
          </td>
        </tr>`;
    })
    .join('') || `
      <tr><td colspan="6" class="empty-state">
        No matching requests. Try a different search or create a new request.
      </td></tr>`;
}
