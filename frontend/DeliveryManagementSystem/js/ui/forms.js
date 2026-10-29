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
function showEditRequestForm(id) {
  const request = system.request(id);
  openModal('EDIT REQUEST', `Edit ${request.id}`, `
    <form id="activeForm" data-form="edit-request" data-id="${esc(id)}" novalidate>
      <div class="modal-body">
        <div class="form-grid">${requestDetailFields(request)}</div>
      </div>
    </form>`, formFooter('Save changes'));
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
function showAssignForm(id) {
  const available = system.availableStaff();
  const options = available.length ?
    '<option value="">— Select a staff member —</option>' +
      available
        .map((s) => `<option value="${esc(s.id)}">${esc(s.name)} · ${esc(s.id)}</option>`)
        .join('') :
    '<option value="">No available delivery staff</option>';
  const warning = available.length ? '' : `
    <p class="form-error">
      No staff are free. Mark a staff member as available on the Delivery
      staff page, or finish another delivery first.
    </p>`;
  openModal('STAFF ALLOCATION', `Assign staff · ${id}`, `
    <form id="activeForm" data-form="assign" data-id="${esc(id)}" novalidate>
      <div class="modal-body">
        <p class="note">
          Only staff who are available and not already on a delivery are listed.
        </p>
        <div class="field">
          <label for="staffId">Available delivery staff *</label>
          <select id="staffId" name="staffId">${options}</select>
        </div>
        ${warning}
      </div>
    </form>`, formFooter('Assign delivery staff'));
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
            <input id="staffName" name="name" placeholder="e.g. Hannah Wilson">
          </div>
          <div class="field">
            <label for="staffPhone">Phone number *</label>
            <input id="staffPhone" name="phone" placeholder="e.g. 0411 100 555">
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
function showRequestDetail(id) {
  const r = system.request(id);
  const customer = system.customer(r.customerId);
  const worker = system.worker(r.staffId);
  const payment = r.payment ?
    `${money(r.payment.amount)} · ${PAYMENT_METHODS[r.payment.method] || ''}` :
    'Not received';
  const failure = r.failureReason ? `
    <div class="section-title">Failure reason</div>
    <p class="note">${esc(r.failureReason)}</p>` : '';
  const notes = r.notes ? `
    <div class="section-title">Instructions</div>
    <p class="note">${esc(r.notes)}</p>` : '';
  openModal('DELIVERY RECORD', r.id, `
    <div class="detail-status">
      ${badge(r.status)}
      <span class="note">Created ${displayDate(r.createdAt)}</span>
    </div>
    <div class="detail-section">
      <div class="detail-grid">
        ${detailField('Customer', esc(customer?.name))}
        ${detailField('Contact', esc(customer?.phone))}
        ${detailField('Pickup location', esc(r.pickupAddress))}
        ${detailField('Destination', esc(r.deliveryAddress))}
        ${detailField('Parcel', `${esc(r.parcel.count)} × ${esc(r.parcel.description)}`)}
        ${detailField('Assigned staff', esc(worker?.name || 'Not assigned'))}
      </div>
      ${notes}
      <div class="section-title">Quote &amp; payment</div>
      <div class="detail-grid">
        ${detailField('Quoted amount', r.quote ? money(r.quote.amount) : 'Not quoted')}
        ${detailField('Payment', esc(payment))}
        ${detailField('Estimated pickup', displayDate(r.quote?.pickupEstimate))}
        ${detailField('Estimated delivery', displayDate(r.quote?.deliveryEstimate))}
      </div>
      ${failure}
    </div>
    <div class="detail-actions">${requestControls(r)}</div>`);
}
