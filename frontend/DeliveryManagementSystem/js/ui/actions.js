'use strict';

/**
 * @fileoverview Controller layer. Turns button clicks and form submissions
 * into calls on the DeliveryManagementSystem facade, then refreshes the
 * screen and tells the user what happened.
 */

/**
 * Asks the user to confirm an action.
 * @param {string} question Question to show.
 * @return {boolean} True when confirmed.
 */
function confirmed(question) {
  return window.confirm(question);
}

/**
 * Runs an operation, re-renders and shows a success message. Business-rule
 * errors are shown to the user; anything unexpected is logged.
 * @param {function(): *} operation Work to perform.
 * @param {string|function(*): string} successMessage Message shown when it
 *     succeeds, or a function building it from the operation's result.
 * @param {function(string)=} onError Shows an error (defaults to a toast).
 * @return {boolean} True when the operation succeeded.
 */
function runAndRefresh(operation, successMessage, onError = toast) {
  try {
    const result = operation();
    closeModal();
    render();
    toast(typeof successMessage === 'function' ?
      successMessage(result) :
      successMessage);
    return true;
  } catch (error) {
    if (!(error instanceof ValidationError)) console.error(error);
    onError(error instanceof ValidationError ?
      error.message :
      'Something went wrong. Please try again.');
    return false;
  }
}

/** Buttons that only open a form or view: action name → opener. */
const OPENERS = Object.freeze({
  'new-request': () => showNewRequestForm(),
  'new-staff': () => showNewStaffForm(),
  'close': () => closeModal(),
  'view-request': (id) => showRequestDetail(id),
  'quote': (id) => showQuoteForm(id),
  'edit-request': (id) => showEditRequestForm(id),
  'assign': (id) => showAssignForm(id),
  'payment': (id) => showPaymentForm(id),
  'fail': (id) => showFailedForm(id),
});

/**
 * Handles a click on an element with a data-action attribute.
 * @param {string} action Action name.
 * @param {string=} id Request or staff ID the action applies to.
 */
function handleAction(action, id) {
  if (OPENERS[action]) {
    try {
      OPENERS[action](id);
    } catch (error) {
      toast(error.message);
    }
    return;
  }
  switch (action) {
    case 'delete-request':
      if (confirmed(`Delete request ${id}? This cannot be undone.`)) {
        runAndRefresh(() => system.removeRequest(id), 'Request deleted.');
      }
      break;
    case 'accept':
      if (confirmed('Confirm that the customer accepts this quote?')) {
        runAndRefresh(() => system.recordQuoteDecision(id, true),
          'Quote accepted. The delivery is ready for staff allocation.');
      }
      break;
    case 'decline':
      if (confirmed('Confirm that the customer declines this quote?')) {
        runAndRefresh(() => system.recordQuoteDecision(id, false),
          'Quote declined. The request is closed.');
      }
      break;
    case 'pickup':
      runAndRefresh(() => system.confirmPickup(id), 'Parcel pickup confirmed.');
      break;
    case 'deliver':
      runAndRefresh(() => system.confirmDelivery(id),
        'Delivery successfully completed.');
      break;
    case 'toggle-availability': {
      const staff = system.worker(id);
      const nowAvailable = !staff.availability.available;
      runAndRefresh(() => system.setStaffAvailability(id, nowAvailable),
        `${staff.name} is now ${nowAvailable ? 'available' : 'unavailable'}.`);
      break;
    }
    case 'remove-staff': {
      const staff = system.worker(id);
      if (confirmed(`Remove ${staff.name}? Their past deliveries are kept.`)) {
        runAndRefresh(() => system.removeStaff(id),
          `${staff.name} was removed from active staff.`);
      }
      break;
    }
    default:
      console.warn(`Unknown action: ${action}`);
  }
}

/** Form name → [operation, success message]. */
const FORM_HANDLERS = Object.freeze({
  'create-request': [
    (v) => system.createRequest(v),
    (r) => `Delivery request ${r.id} created.`,
  ],
  'edit-request': [
    (v, id) => system.updateRequest(id, v),
    () => 'Delivery request updated.',
  ],
  'quote': [
    (v, id) => system.prepareQuote(id, v),
    () => 'Quote saved and ready for the customer to accept or decline.',
  ],
  'assign': [
    (v, id) => system.assignStaff(id, v.staffId),
    (staff) => `${staff.name} assigned to the delivery.`,
  ],
  'payment': [
    (v, id) => system.recordPayment(id, v.method),
    (p) => `${PAYMENT_METHODS[p.method]} payment of ${money(p.amount)} recorded (simulated).`,
  ],
  'failed': [
    (v, id) => system.reportFailedDelivery(id, v.reason),
    () => 'Failed delivery recorded.',
  ],
  'add-staff': [
    (v) => system.addStaff(v),
    (staff) => `${staff.name} added as ${staff.id}.`,
  ],
});

/**
 * Handles submission of the form in the modal dialog.
 * @param {!SubmitEvent} event Submit event.
 */
function submitActiveForm(event) {
  const form = /** @type {!HTMLFormElement} */ (event.target);
  if (form.id !== 'activeForm') return;
  event.preventDefault();
  const handler = FORM_HANDLERS[form.dataset.form];
  if (!handler) return;
  const [operation, message] = handler;
  const succeeded = runAndRefresh(
    () => operation(formValues(form), form.dataset.id),
    message,
    showFormError,
  );
  if (succeeded && form.dataset.form === 'create-request') {
    showPage('requests');
  }
}
