
'use strict';

/** @fileoverview Draws the Delivery requests table with search and filter. */

/** Renders delivery requests retrieved from the FastAPI backend. */
async function renderRequests() {
  const tbody = $('#requestsBody');

  if (!tbody) return;

  tbody.innerHTML = `
    <tr>
      <td colspan="6" class="empty-state">
        Loading delivery requests...
      </td>
    </tr>`;

  try {
    // Fetch deliveries, assignments and staff from PostgreSQL
    const [deliveryRes, assignmentRes, staffRes] = await Promise.all([
      apiService.getDeliveries(),
      apiService.getAssignments(),
      apiService.getStaff()
    ]);

    const deliveries = deliveryRes.deliveries || [];
    const assignments = assignmentRes.assignments || [];
    const staff = staffRes.staff || [];

    // Update sidebar count using real backend deliveries
    const navCount = $('#navRequestCount');

    if (navCount) {
      navCount.textContent = String(deliveries.length);
    }

    // Get search and status filter values
    const search = ($('#requestSearch')?.value || '')
      .trim()
      .toLowerCase();

    const status = $('#requestStatusFilter')?.value || 'all';

    // Filter deliveries by customer, ID, address, or status
    const matched = deliveries.filter((r) => {
      const text = [
        r.id,
        r.customer_name,
        r.delivery_address
      ];

      return (
        (status === 'all' || r.status === status) &&
        text.some((value) =>
          String(value ?? '').toLowerCase().includes(search)
        )
      );
    });

    // Display deliveries in the table
    tbody.innerHTML = matched
      .map((r) => {

        // Find assignment for this delivery
        const assignment = assignments.find(
          (a) => a.delivery_id === r.id
        );

        // Find the assigned staff member
        const staffMember = assignment
          ? staff.find((s) => s.id === assignment.staff_id)
          : null;

        const staffName = staffMember
          ? staffMember.name
          : 'Not assigned';

        return `
          <tr>
            <td>
              <strong>#${esc(r.id)}</strong>
              <small>
                ${r.created_at ? displayDate(r.created_at) : ''}
              </small>
            </td>

            <td>
              <strong>${esc(r.customer_name)}</strong>
            </td>

            <td>
              <strong>${esc(r.delivery_address)}</strong>
            </td>

            <td>
              ${badge(r.status)}
            </td>

            <td>
              ${esc(staffName)}
            </td>

            <td>
              <button
                class="table-action"
                data-action="view-request"
                data-id="${esc(r.id)}">
                View details
              </button>
            </td>
          </tr>`;
      })
      .join('') || `
        <tr>
          <td colspan="6" class="empty-state">
            No matching deliveries found.
          </td>
        </tr>`;

  } catch (error) {
    console.error('Failed to load deliveries:', error);

    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="empty-state">
          Failed to load deliveries from backend.
        </td>
      </tr>`;
  }
}
