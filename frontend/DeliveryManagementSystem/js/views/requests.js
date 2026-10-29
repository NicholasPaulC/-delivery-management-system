'use strict';
function renderRequests() {
    const search = ($('#requestSearch').value || '').trim().toLowerCase();
    const status = $('#requestStatusFilter').value;
    const matched = system.requests.filter(r => (status === 'all' || r.status === status) && [r.id, system.customer(r.customerId)?.name, r.pickupAddress, r.deliveryAddress].some(v => (v || '').toLowerCase().includes(search)));
    $('#requestsBody').innerHTML = matched.map(r => `<tr>
          <td>
          <strong>${esc(r.id)}</strong>
          <small>${displayDate(r.createdAt)}</small>
          </td>
          <td>
          <strong>${esc(system.customer(r.customerId)?.name)}</strong>
          <small>${esc(system.customer(r.customerId)?.phone)}</small>
          </td>
          <td>
          <strong>${esc(r.pickupAddress)}</strong>
          <small>To ${esc(r.deliveryAddress)}</small>
          </td>
          <td>${badge(r.status)}</td>
          <td>${esc(system.worker(r.staffId)?.name || 'Not assigned')}</td>
          <td>
          <button class="table-action" data-action="view-request" data-id="${esc(r.id)}">View details</button>
          </td>
          </tr>`).join('') || '<tr><td colspan="6" class="empty-state">No matching requests. Try a different search or create a new request.</td></tr>';
}
