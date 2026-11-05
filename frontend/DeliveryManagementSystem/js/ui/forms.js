'use strict';

/**
 * @fileoverview Builds the modal dialogs: data-entry forms and the delivery
 * record view. Each form has a data-form attribute that tells
 * submitActiveForm() (actions.js) which operation to run.
 */

/**
 * Opens the modal dialog.
 * @param {string} eyebrow Small heading above the title.
 * @param {string} title Dialog title.
 * @param {string} inner HTML for the dialog body.
 * @param {string=} footer HTML for the dialog buttons.
 */
function openModal(eyebrow, title, inner, footer = '') {
  $('#modalEyebrow').textContent = eyebrow;
  $('#modalTitle').textContent = title;
  $('#modalContent').innerHTML = inner + footer;
  $('#modalOverlay').hidden = false;
  $('#modalContent').querySelector('input, select, textarea, button')?.focus();
}

/** Closes the modal dialog and clears its content. */
function closeModal() {
  $('#modalOverlay').hidden = true;
  $('#modalContent').innerHTML = '';
}

/**
 * Shows a validation message at the top of the open form.
 * @param {string} message Message for the user.
 */
function showFormError(message) {
  let box = $('#formError');
  if (!box) {
    box = document.createElement('div');
    box.id = 'formError';
    box.className = 'form-error';
    box.setAttribute('role', 'alert');
    $('#modalContent .modal-body')?.prepend(box);
  }
  box.textContent = message;
}

/**
 * @param {string} label Text of the submit button.
 * @return {string} HTML for the Cancel and submit buttons.
 */
function formFooter(label) {
  return `
    <div class="modal-footer">
      <button type="button" class="secondary-btn" data-action="close">Cancel</button>
      <button class="primary-btn" type="submit" form="activeForm">${label}</button>
    </div>`;
}

/**
 * Reads every named field of a form.
 * @param {!HTMLFormElement} form The form.
 * @return {!Object<string, string>} Field values by name.
 */
function formValues(form) {
  return /** @type {!Object<string, string>} */ (
    Object.fromEntries(new FormData(form).entries())
  );
}

/**
 * Returns the address, parcel and notes fields shared by create and edit.
 * @param {?DeliveryRequest=} request Request whose values pre-fill the form.
 * @return {string} HTML fields.
 */
function requestDetailFields(request = null) {
  return `
    <div class="field">
      <label for="pickupAddress">Pickup address *</label>
      <input id="pickupAddress" name="pickupAddress"
          placeholder="e.g. 21 Smith St, Fitzroy VIC 3065"
          value="${esc(request?.pickupAddress)}">
    </div>
    <div class="field">
      <label for="deliveryAddress">Delivery address *</label>
      <input id="deliveryAddress" name="deliveryAddress"
          placeholder="e.g. 9 Church St, Richmond VIC 3121"
          value="${esc(request?.deliveryAddress)}">
    </div>
    <div class="field">
      <label for="description">Parcel description *</label>
      <input id="description" name="description"
          placeholder="e.g. Documents, books"
          value="${esc(request?.parcel.description)}">
    </div>
    <div class="field">
      <label for="count">Number of parcels * (1–50)</label>
      <input id="count" name="count" type="number" min="1" max="50"
          value="${esc(request?.parcel.count ?? 1)}">
    </div>
    <div class="field full">
      <label for="notes">Special instructions (optional, max 300 characters)</label>
      <textarea id="notes" name="notes"
          placeholder="Pickup instructions or parcel handling notes"
          >${esc(request?.notes)}</textarea>
    </div>`;
}

/** Opens the "Create delivery request" form (empty). */
function showNewRequestForm() {
  openModal('NEW DELIVERY', 'Create delivery request', `
    <form id="activeForm" data-form="create-request" novalidate>
      <div class="modal-body">
        <p class="note">Fields marked * are required.</p>
        <div class="form-grid">
          <div class="field">
            <label for="name">Customer name *</label>
            <input id="name" name="name" placeholder="e.g. Olivia Bennett">
          </div>
          <div class="field">
            <label for="phone">Phone number *</label>
            <input id="phone" name="phone" placeholder="e.g. 0412 345 678">
          </div>
          <div class="field full">
            <label for="email">Email (optional)</label>
            <input id="email" name="email" placeholder="customer@example.com">
          </div>
          ${requestDetailFields()}
        </div>
      </div>
    </form>`, formFooter('Create delivery request'));
}

/** @param {string} id Tracking ID of the request to edit. */

async function showEditRequestForm(id) {
  try {
    const response = await apiService.getDeliveries();
    const deliveries = response.deliveries || [];

    const request = deliveries.find(
      (r) => String(r.id) === String(id)
    );

    if (!request) {
      toast('Delivery request not found.');
      return;
    }

    openModal('EDIT REQUEST', `Edit #${request.id}`, `
      <form id="activeForm"
            data-form="edit-request"
            data-id="${esc(request.id)}"
            novalidate>

        <div class="modal-body">
          <div class="form-grid">

            <div class="field full">
              <label for="editCustomerName">Customer name *</label>
              <input
                id="editCustomerName"
                name="customer_name"
                value="${esc(request.customer_name)}"
                required>
            </div>

            <div class="field full">
              <label for="editDeliveryAddress">Delivery address *</label>
              <input
                id="editDeliveryAddress"
                name="delivery_address"
                value="${esc(request.delivery_address)}"
                required>
            </div>

            <div class="field full">
              <label for="editStatus">Delivery status *</label>
              <select id="editStatus" name="status">
                <option value="pending"
                  ${request.status === 'pending' ? 'selected' : ''}>
                  Pending
                </option>
                <option value="in_transit"
                  ${request.status === 'in_transit' ? 'selected' : ''}>
                  In transit
                </option>
                <option value="delivered"
                  ${request.status === 'delivered' ? 'selected' : ''}>
                  Delivered
                </option>
              </select>
            </div>

          </div>
        </div>
      </form>
    `, formFooter('Save changes'));

  } catch (error) {
    console.error('Failed to load delivery:', error);
    toast('Unable to load delivery information.');
  }
}


/** @param {string} id Tracking ID of the request to quote. */
function showQuoteForm(id) {
  const request = system.request(id);
  const quote = request.quote;
  openModal('COST ESTIMATE', `Prepare quote · ${request.id}`, `
    <form id="activeForm" data-form="quote" data-id="${esc(id)}" novalidate>
      <div class="modal-body">
        <p class="note">
          Enter the price and estimated dates. The customer then accepts or
          declines the quote.
        </p>
        <div class="form-grid">
          <div class="field full">
            <label for="amount">Delivery cost (AUD) *</label>
            <input id="amount" type="number" name="amount" min="0.01"
                step="0.01" placeholder="e.g. 45.00"
                value="${esc(quote?.amount ?? '')}">
          </div>
          <div class="field">
            <label for="pickupEstimate">Estimated pickup date *</label>
            <input id="pickupEstimate" type="date" name="pickupEstimate"
                min="${dateISO(0)}"
                value="${esc(quote?.pickupEstimate || dateISO(0))}">
          </div>
          <div class="field">
            <label for="deliveryEstimate">Estimated delivery date *</label>
            <input id="deliveryEstimate" type="date" name="deliveryEstimate"
                min="${dateISO(0)}"
                value="${esc(quote?.deliveryEstimate || dateISO(1))}">
          </div>
        </div>
      </div>
    </form>`, formFooter('Save quote'));
}

/** @param {string} id Tracking ID of the request to allocate. */

async function showAssignForm(id) {
  try {
    // Retrieve staff from PostgreSQL
    const response = await apiService.getStaff();
    const staff = response.staff || [];

    // Only show available delivery drivers
    const available = staff.filter(
      (s) => s.role === 'delivery' && s.is_available === true
    );

    const options = available.length
      ? '<option value="">— Select a staff member —</option>' +
        available.map((s) =>
          `<option value="${esc(s.id)}">
            ${esc(s.name)} · #${esc(s.id)}
          </option>`
        ).join('')
      : '<option value="">No available delivery staff</option>';

    const warning = available.length ? '' : `
      <p class="form-error">
        No delivery staff are currently available.
        Please update staff availability first.
      </p>`;

    openModal('STAFF ALLOCATION', `Assign staff · #${id}`, `
      <form id="activeForm" data-form="assign"
            data-id="${esc(id)}" novalidate>
        <div class="modal-body">
          <p class="note">
            Select an available delivery driver.
          </p>
          <div class="field">
            <label for="staffId">Available delivery staff *</label>
            <select id="staffId" name="staffId" required>
              ${options}
            </select>
          </div>
          ${warning}
        </div>
      </form>`,
      formFooter('Assign delivery staff')
    );

  } catch (error) {
    console.error('Failed to load available staff:', error);
    toast('Unable to load delivery staff.');
  }
}


async function showReassignStaff(assignmentId) {
  try {
    // Retrieve assignments and staff from PostgreSQL
    const [assignmentRes, staffRes] = await Promise.all([
      apiService.getAssignments(),
      apiService.getStaff()
    ]);

    const assignments = assignmentRes.assignments || [];
    const staff = staffRes.staff || [];

    // Find the current assignment
    const assignment = assignments.find(
      (a) => String(a.id) === String(assignmentId)
    );

    if (!assignment) {
      toast('Assignment not found.');
      return;
    }

    // Find the currently assigned driver
    const currentStaff = staff.find(
      (s) => String(s.id) === String(assignment.staff_id)
    );

    // Only show available delivery drivers
    const available = staff.filter(
      (s) => s.role === 'delivery' && s.is_available === true
    );

    const options = available.length
      ? '<option value="">— Select a staff member —</option>' +
        available.map((s) => `
          <option value="${esc(s.id)}">
            ${esc(s.name)} · #${esc(s.id)}
          </option>
        `).join('')
      : '<option value="">No available delivery staff</option>';

    const warning = available.length ? '' : `
      <p class="form-error">
        No delivery staff are currently available.
      </p>
    `;

    openModal(
      'STAFF REALLOCATION',
      `Reassign delivery · #${assignment.delivery_id}`,
      `
      <form
        id="activeForm"
        data-form="reassign"
        data-id="${esc(assignmentId)}"
        novalidate
      >
        <div class="modal-body">
          <p class="note">
            Current staff:
            <strong>${esc(currentStaff?.name || 'Unknown')}</strong>
          </p>

          <div class="field">
            <label for="staffId">New delivery staff *</label>
            <select id="staffId" name="staffId" required>
              ${options}
            </select>
          </div>

          ${warning}
        </div>
      </form>
      `,
      formFooter('Reassign delivery staff')
    );

  } catch (error) {
    console.error('Failed to load reassignment form:', error);
    toast('Unable to load reassignment form.');
  }
}


/** @param {string} id Tracking ID of the picked-up request. */
function showPaymentForm(id) {
  const request = system.request(id);
  openModal('PAYMENT', `Record payment · ${id}`, `
    <form id="activeForm" data-form="payment" data-id="${esc(id)}" novalidate>
      <div class="modal-body">
        <p class="note">
          Amount due: <strong>${money(request.quote.amount)}</strong>.
          This demo does not process real payments.
        </p>
        <div class="field">
          <label for="method">Payment method *</label>
          <select id="method" name="method">
            <option value="">— Select —</option>
            ${Object.entries(PAYMENT_METHODS)
              .map(([key, label]) => `<option value="${key}">${label}</option>`)
              .join('')}
          </select>
        </div>
      </div>
    </form>`, formFooter('Confirm payment received'));
}

/** @param {string} id Tracking ID of the request that failed. */
function showFailedForm(id) {
  openModal('FAILED DELIVERY', `Report failed delivery · ${id}`, `
    <form id="activeForm" data-form="failed" data-id="${esc(id)}" novalidate>
      <div class="modal-body">
        <div class="field">
          <label for="reason">Reason *</label>
          <textarea id="reason" name="reason"
              placeholder="e.g. Recipient not home, wrong address"></textarea>
        </div>
      </div>
    </form>`, formFooter('Report failed delivery'));
}

/** Opens the "Add delivery staff" form. */

function showNewStaffForm() {
  openModal('TEAM', 'Add delivery staff', `
    <form id="activeForm" data-form="add-staff" novalidate>
      <div class="modal-body">
        <div class="form-grid">

          <div class="field">
            <label for="staffName">Full name *</label>
            <input id="staffName" name="name"
              placeholder="e.g. Hannah Wilson" required>
          </div>

          <div class="field">
            <label for="staffEmail">Email address *</label>
            <input id="staffEmail" name="email" type="email"
              placeholder="e.g. hannah@example.com" required>
          </div>

          <div class="field">
            <label for="staffPhone">Phone number</label>
            <input id="staffPhone" name="phone"
              placeholder="e.g. 0411 100 555">
          </div>

          <div class="field">
            <label for="staffRole">Staff role *</label>
            <select id="staffRole" name="role">
              <option value="delivery">Delivery staff</option>
              <option value="office">Office staff</option>
            </select>
          </div>

          <div class="field full">
            <label for="available">Available for deliveries now? *</label>
            <select id="available" name="available">
              <option value="yes">Yes, available</option>
              <option value="no">No, unavailable</option>
            </select>
          </div>

        </div>
      </div>
    </form>`, formFooter('Add staff member'));
}


/**
 * Returns the action buttons for a request in its current status.
 * @param {!DeliveryRequest} r The request.
 * @return {string} HTML buttons or a note.
 */
function requestControls(r) {
  const id = esc(r.id);
  const button = (action, label, style = 'primary-btn') =>
    `<button class="${style}" data-action="${action}" data-id="${id}">${label}</button>`;
  switch (r.status) {
    case 'requested':
      return button('quote', 'Prepare quote') +
        button('edit-request', 'Edit request', 'secondary-btn') +
        button('delete-request', 'Delete', 'secondary-btn danger-btn');
    case 'quoted':
      return button('accept', 'Customer accepts') +
        button('decline', 'Customer declines', 'secondary-btn danger-btn') +
        button('quote', 'Revise quote', 'secondary-btn');
    case 'accepted':
      return button('assign', 'Assign delivery staff');
    case 'assigned':
      return button('pickup', 'Confirm parcel pickup');
    case 'picked_up':
      return r.payment ?
        button('deliver', 'Mark delivered') +
          button('fail', 'Report failed delivery', 'secondary-btn danger-btn') :
        button('payment', 'Record payment');
    case 'declined':
      return '<span class="note">The customer declined the quote. This request is closed.</span>';
    case 'delivered':
      return '<span class="note">Delivered. The record is kept for reporting.</span>';
    case 'failed':
      return '<span class="note">Delivery failed. The record is kept for reporting.</span>';
    default:
      return '';
  }
}

/**
 * Returns one label/value pair for the record view.
 * @param {string} label Field label.
 * @param {string} value Already-escaped value.
 * @return {string} HTML.
 */
function detailField(label, value) {
  return `<div class="detail-field"><span>${label}</span><strong>${value}</strong></div>`;
}

/** @param {string} id Tracking ID of the request to show. */


async function showRequestDetail(id) {
  try {
    // Retrieve deliveries, assignments and staff from PostgreSQL
    const [deliveryRes, assignmentRes, staffRes, paymentRes] =
  await Promise.all([
    apiService.getDeliveries(),
    apiService.getAssignments(),
    apiService.getStaff(),
    apiService.getPayments()
  ]);

    const deliveries = deliveryRes.deliveries || [];
    const assignments = assignmentRes.assignments || [];
    const staff = staffRes.staff || [];
    const payments = paymentRes.payments || [];

    // Find selected delivery
    const r = deliveries.find(
      (delivery) => String(delivery.id) === String(id)
    );

    if (!r) {
      toast('Delivery request not found.');
      return;
    }

    // Find the payment associated with this delivery
    const payment = payments.find(
      (p) => String(p.delivery_id) === String(r.id)
    );

    if (!r) {
      toast('Delivery request not found.');
      return;
    }

    // Find assigned staff
    const assignment = assignments.find(
      (a) => String(a.delivery_id) === String(r.id)
    );

    const worker = assignment
      ? staff.find((s) => String(s.id) === String(assignment.staff_id))
      : null;

    // Check whether the delivery can be assigned
    const canAssign =
      !assignment &&
      !['delivered', 'failed', 'cancelled'].includes(
        r.status.toLowerCase()
      );

    // Show Assign staff button when eligible
    const assignButton = canAssign ? `
      <button
        class="primary-btn"
        data-action="assign"
        data-id="${esc(r.id)}">
        Assign staff
      </button>
    ` : '';
      
    const canReassign =
      !!assignment &&
      !['delivered', 'failed', 'cancelled'].includes(
        String(r.status).toLowerCase()
      );

    const reassignButton = canReassign ? `
      <button
        class="primary-btn"
        data-action="reassign-staff"
        data-id="${esc(assignment.id)}">
        Reassign staff
      </button>
    ` : '';

    const deliveryStatus = String(r.status).toLowerCase();

    const canUpdateStatus =
      assignment &&
      !['delivered', 'failed', 'cancelled'].includes(deliveryStatus);

    const nextStatuses = {
      pending: ['in_transit'],
      in_transit: ['delivered', 'failed']
    };

    const allowedStatuses = nextStatuses[deliveryStatus] || [];

    const statusOptions = allowedStatuses.map((status) => {
      const label = {
        in_transit: 'In Transit',
        delivered: 'Delivered',
        failed: 'Failed'
      }[status];

      return `<option value="${status}">${label}</option>`;
    }).join('');

    const statusControls = canUpdateStatus && allowedStatuses.length ? `
      <div class="detail-section">
        <div class="field">
          <label for="deliveryStatusSelect">Update delivery status</label>
          <select id="deliveryStatusSelect">
            ${statusOptions}
          </select>
        </div>
        <button
          class="primary-btn"
          data-action="update-delivery-status"
          data-id="${esc(r.id)}">
          Update status
        </button>
      </div>
    ` : '';

   
    const paymentSection = `
      <div class="detail-section">
        <h3>Payment Details</h3>

        ${payment ? `
          <div class="detail-grid">
            ${detailField('Payment status', esc(payment.status))}
            ${detailField('Amount', money(payment.amount))}
            ${detailField('Payment method', esc(payment.payment_method))}
          </div>

          ${payment.status === 'pending' ? `
            <button
              class="primary-btn"
              data-action="confirm-payment"
              data-id="${esc(payment.id)}"
              data-delivery-id="${esc(r.id)}">
              Confirm Payment Collected
            </button>
          ` : ''}

        ` : deliveryStatus === 'delivered' ? `
          <div class="field">
            <label for="paymentAmount">Payment amount ($)</label>
            <input
              type="number"
              id="paymentAmount"
              min="0.01"
              step="0.01"
              placeholder="Enter payment amount"
            >
          </div>

          <div class="field">
            <label for="paymentMethod">Payment method</label>
            <select id="paymentMethod">
              <option value="cash">Cash</option>
              <option value="card">Card</option>
            </select>
          </div>

          <button
            class="primary-btn"
            data-action="record-payment"
            data-id="${esc(r.id)}">
            Record Payment
          </button>

        ` : `
          <p class="note">
            Payment can be recorded after delivery is completed.
          </p>
        `}
      </div>
    `;

    openModal('DELIVERY RECORD', `#${r.id}`, `
      <div class="detail-status">
        ${badge(r.status)}
        <span class="note">
          Created ${r.created_at ? displayDate(r.created_at) : 'Unknown'}
        </span>
      </div>

      <div class="detail-section">
        <div class="detail-grid">
          ${detailField('Customer', esc(r.customer_name))}
          ${detailField('Destination', esc(r.delivery_address))}
          ${detailField('Status', esc(r.status))}
          ${detailField(
            'Assigned staff',
            esc(worker?.name || 'Not assigned')
          )}
        </div>
      </div>

      ${statusControls}
      ${paymentSection}
      
      <div class="detail-actions">
        ${assignButton}
        ${reassignButton}

        <button
          class="primary-btn"
          data-action="edit-request"
          data-id="${esc(r.id)}">
          Edit delivery
        </button>

        <button
          class="secondary-btn danger-btn"
          data-action="delete-request"
          data-id="${esc(r.id)}">
          Delete delivery
        </button>
      </div>

    `);

  } catch (error) {
    console.error('Failed to load delivery details:', error);
    toast('Unable to load delivery details.');
  }
}


