'use strict';
function modal(eyebrow, title, inner, footer = '') { $('#modalEyebrow').textContent = eyebrow; $('#modalTitle').textContent = title; $('#modalContent').innerHTML = inner + footer; $('#modalOverlay').hidden = false; $('#modalContent').querySelector('input,select,textarea,button')?.focus(); }
function closeModal() { $('#modalOverlay').hidden = true; $('#modalContent').innerHTML = ''; }
function errorInForm(message) { let el = $('#formError'); if (!el) {
    const div = document.createElement('div');
    div.id = 'formError';
    div.className = 'form-error';
    const body = $('#modalContent .modal-body');
    body?.prepend(div);
    el = div;
} if (el)
    el.textContent = message; }
function formFooter(action, label) { return `<div class="modal-footer">
          <button type="button" class="secondary-btn" data-action="close">Cancel</button>
          <button class="primary-btn" type="submit" form="activeForm">${label}</button>
          </div>`; }
function newRequest() { modal('NEW DELIVERY', 'Create delivery request', `<form id="activeForm">
          <div class="modal-body">
          <div class="form-grid">
          <div class="field">
          <label>Customer name *</label>
          <input name="name" placeholder="e.g. Olivia Bennett" required minlength="2">
          </div>
          <div class="field">
          <label>Phone number *</label>
          <input name="phone" placeholder="0412 345 678" required>
          </div>
          <div class="field full">
          <label>Email (optional)</label>
          <input name="email" type="email" placeholder="customer@example.com">
          </div>
          <div class="field">
          <label>Pickup address *</label>
          <input name="pickupAddress" placeholder="Melbourne VIC" required>
          </div>
          <div class="field">
          <label>Delivery address *</label>
          <input name="deliveryAddress" placeholder="Richmond VIC" required>
          </div>
          <div class="field">
          <label>Parcel description *</label>
          <input name="description" placeholder="Documents, books..." required>
          </div>
          <div class="field">
          <label>Number of parcels *</label>
          <input name="count" type="number" min="1" max="50" value="1" required>
          </div>
          <div class="field full">
          <label>Special instructions (optional)</label>
          <textarea name="notes" placeholder="Pickup instructions or parcel handling notes">
          </textarea>
          </div>
          </div>
          </div>
          </form>`, formFooter('create', 'Create delivery request')); }
function formValues(form) { return Object.fromEntries(new FormData(form).entries()); }
function quoteForm(id) { const r = system.request(id); modal('COST ESTIMATE', `Prepare quote · ${r.id}`, `<form id="activeForm" data-id="${esc(id)}">
          <div class="modal-body">
          <p class="note">An office staff member provides a price and estimated pickup and delivery dates for customer acceptance.</p>
          <div class="form-grid">
          <div class="field full">
          <label>Delivery cost (AUD) *</label>
          <input type="number" name="amount" min="0.01" step="0.01" value="${r.quote?.amount || ''}" placeholder="45.00" required>
          </div>
          <div class="field">
          <label>Estimated pickup date *</label>
          <input type="date" name="pickupEstimate" value="${r.quote?.pickupEstimate || dateISO(0)}" required>
          </div>
          <div class="field">
          <label>Estimated delivery date *</label>
          <input type="date" name="deliveryEstimate" value="${r.quote?.deliveryEstimate || dateISO(1)}" required>
          </div>
          </div>
          </div>
          </form>`, formFooter('quote', 'Save quote')); }
function editForm(id) { const r = system.request(id); modal('EDIT REQUEST', `Edit ${r.id}`, `<form id="activeForm" data-id="${esc(id)}">
          <div class="modal-body">
          <div class="form-grid">
          <div class="field">
          <label>Pickup address *</label>
          <input name="pickupAddress" required value="${esc(r.pickupAddress)}">
          </div>
          <div class="field">
          <label>Delivery address *</label>
          <input name="deliveryAddress" required value="${esc(r.deliveryAddress)}">
          </div>
          <div class="field">
          <label>Parcel description *</label>
          <input name="description" required value="${esc(r.parcel.description)}">
          </div>
          <div class="field">
          <label>Parcel quantity *</label>
          <input name="count" type="number" min="1" max="50" required value="${r.parcel.count}">
          </div>
          <div class="field full">
          <label>Instructions</label>
          <textarea name="notes">${esc(r.notes)}</textarea>
          </div>
          </div>
          </div>
          </form>`, formFooter('edit', 'Save changes')); }
function assignForm(id) { const r = system.request(id); const available = system.scheduler.availableStaff(r); modal('STAFF ALLOCATION', `Assign staff · ${id}`, `<form id="activeForm" data-id="${esc(id)}">
          <div class="modal-body">
          <p class="note">Only active, available staff without an unfinished assignment can be selected.</p>
          <div class="field">
          <label>Available delivery staff *</label>
          <select name="staffId" required>${available.length ? available.map(s => `<option value="${esc(s.id)}">${esc(s.name)} · ${esc(s.id)}</option>`).join('') : '<option value="">No available delivery staff</option>'}</select>
          </div>${!available.length ? '<p class="form-error">No staff are free. Update availability or complete another delivery before assigning this request.</p>' : ''}</div>
          </form>`, available.length ? formFooter('assign', 'Assign delivery staff') : '<div class="modal-footer"><button class="secondary-btn" data-action="close">Close</button></div>'); }
function detail(id) {
    const r = system.request(id), customer = system.customer(r.customerId), worker = system.worker(r.staffId);
    const controls = { requested: `<button class="primary-btn" data-action="quote" data-id="${esc(id)}">Prepare quote</button>
          <button class="secondary-btn" data-action="edit-request" data-id="${esc(id)}">Edit request</button>
          <button class="secondary-btn danger-btn" data-action="delete-request" data-id="${esc(id)}">Delete</button>`, quoted: `<button class="primary-btn" data-action="accept" data-id="${esc(id)}">Accept quote</button>
          <button class="secondary-btn" data-action="quote" data-id="${esc(id)}">Revise quote</button>`, accepted: `<button class="primary-btn" data-action="assign" data-id="${esc(id)}">Assign delivery staff</button>`, assigned: `<button class="primary-btn" data-action="pickup" data-id="${esc(id)}">Confirm parcel pickup</button>`, picked_up: r.payment ? `<button class="primary-btn" data-action="deliver" data-id="${esc(id)}">Mark delivered</button>` : `<button class="primary-btn" data-action="payment" data-id="${esc(id)}">Confirm payment received</button>`, delivered: '<span class="note">Delivery successfully completed. This record is retained for reporting.</span>' };
    modal('DELIVERY RECORD', r.id, `<div class="detail-status">${badge(r.status)}<span class="note">Created ${displayDate(r.createdAt)}</span>
          </div>
          <div class="detail-section">
          <div class="detail-grid">
          <div class="detail-field">
          <span>Customer</span>
          <strong>${esc(customer?.name)}</strong>
          </div>
          <div class="detail-field">
          <span>Contact</span>
          <strong>${esc(customer?.phone)}</strong>
          </div>
          <div class="detail-field">
          <span>Pickup location</span>
          <strong>${esc(r.pickupAddress)}</strong>
          </div>
          <div class="detail-field">
          <span>Destination</span>
          <strong>${esc(r.deliveryAddress)}</strong>
          </div>
          <div class="detail-field">
          <span>Parcel</span>
          <strong>${esc(r.parcel.count)} × ${esc(r.parcel.description)}</strong>
          </div>
          <div class="detail-field">
          <span>Assigned staff</span>
          <strong>${esc(worker?.name || 'Not assigned')}</strong>
          </div>
          </div>${r.notes ? `<div class="section-title">Instructions</div>
          <p class="note">${esc(r.notes)}</p>` : ''}<div class="section-title">Quote & payment</div>
          <div class="detail-grid">
          <div class="detail-field">
          <span>Quoted amount</span>
          <strong>${r.quote ? money(r.quote.amount) : 'Not quoted'}</strong>
          </div>
          <div class="detail-field">
          <span>Payment</span>
          <strong>${r.payment ? 'Confirmed' : 'Not received'}</strong>
          </div>
          <div class="detail-field">
          <span>Estimated pickup</span>
          <strong>${displayDate(r.quote?.pickupEstimate)}</strong>
          </div>
          <div class="detail-field">
          <span>Estimated delivery</span>
          <strong>${displayDate(r.quote?.deliveryEstimate)}</strong>
          </div>
          </div>
          </div>
          <div class="detail-actions">${controls[r.status]}</div>`);
}
