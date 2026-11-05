
'use strict';

/**
 * @fileoverview Controller layer. Handles button clicks and form submissions,
 * updates the backend or local system, and refreshes the interface.
 */

/** Asks the user to confirm an action. */
function confirmed(question) {
  return window.confirm(question);
}

/**
 * Runs an operation, waits for completion, refreshes the UI,
 * and displays a success or error message.
 */


async function runAndRefresh(
  operation,
  successMessage,
  onError = toast
) {
  try {
    const result = await operation();

    closeModal();
    await render();

    toast(
      typeof successMessage === 'function'
        ? successMessage(result)
        : successMessage
    );

    return true;
  } catch (error) {
    console.error(error);

    const message = error instanceof Error
      ? error.message
      : 'Something went wrong. Please try again.';

    onError(message);
    return false;
  }
}



/** Buttons that open forms or views. */

const OPENERS = Object.freeze({
  'new-request': () => showNewRequestForm(),
  'new-staff': () => showNewStaffForm(),
  'close': () => closeModal(),
  'view-request': (id) => showRequestDetail(id),
  'quote': (id) => showQuoteForm(id),
  'edit-request': (id) => showEditRequestForm(id),
  'assign': (id) => showAssignForm(id),
  'reassign-staff': (id) => showReassignStaff(id),
  'payment': (id) => showPaymentForm(id),
  'fail': (id) => showFailedForm(id),
});



async function updateDeliveryStatus(id, newStatus) {
  try {
    const response = await apiService.getDeliveries();

    const delivery = (response.deliveries || []).find(
      (d) => String(d.id) === String(id)
    );

    if (!delivery) {
      toast('Delivery not found.');
      return;
    }

    await apiService.updateDelivery(id, {
      customer_name: delivery.customer_name,
      delivery_address: delivery.delivery_address,
      status: newStatus
    });

    await render();
    await showRequestDetail(id);

    toast(`Delivery #${id} updated to ${newStatus}.`);
  } catch (error) {
    console.error('Failed to update delivery status:', error);
    toast(error.message || 'Unable to update delivery status.');
  }
}


/** Handles buttons with a data-action attribute. */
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
    
     case 'update-delivery-status': {
      /** @type {HTMLSelectElement | null} */
      const statusSelect = document.querySelector('#deliveryStatusSelect');

      const newStatus = statusSelect ? statusSelect.value : '';

      if (!newStatus) {
        toast('Please select a delivery status.');
        break;
      }

      updateDeliveryStatus(id, newStatus);
      break;
    }

    
      case 'record-payment': {
        const amountInput = document.querySelector('#paymentAmount');
        const methodSelect = document.querySelector('#paymentMethod');

        const amount = Number(amountInput?.value);
        const method = methodSelect?.value;

        if (!amountInput || amountInput.value.trim() === '' ||
            !Number.isFinite(amount) || amount <= 0) {
          toast('Please enter a valid payment amount.');
          break;
        }

        if (!['cash', 'card'].includes(method)) {
          toast('Please select a valid payment method.');
          break;
        }

        if (!confirmed(`Confirm ${money(amount)} was collected by ${method}?`)) {
          break;
        }

        runAndRefresh(
          async () => {
            const response = await apiService.createPayment({
              delivery_id: Number(id),
              amount: amount,
              payment_method: method
            });

            const paymentId = response.payment.id;

            await apiService.updatePayment(paymentId, {
              status: 'paid'
            });
          },
          'Payment recorded successfully.'
        );

        break;
      }

      case 'confirm-payment': {
        if (!confirmed('Confirm this payment has been collected?')) {
          break;
        }

        runAndRefresh(
          () => apiService.updatePayment(Number(id), {
            status: 'paid'
          }),
          'Payment confirmed successfully.'
        );

        break;
      }

    
    case 'delete-request':
      if (confirmed(`Delete request #${id}? This cannot be undone.`)) {
        runAndRefresh(
          async () => {
            await apiService.deleteDelivery(id);
          },
          'Delivery request deleted successfully.'
        );
      }
      break;


    case 'accept':
      if (confirmed('Confirm that the customer accepts this quote?')) {
        runAndRefresh(
          () => system.recordQuoteDecision(id, true),
          'Quote accepted. The delivery is ready for staff allocation.'
        );
      }
      break;

    case 'decline':
      if (confirmed('Confirm that the customer declines this quote?')) {
        runAndRefresh(
          () => system.recordQuoteDecision(id, false),
          'Quote declined. The request is closed.'
        );
      }
      break;

    case 'pickup':
      runAndRefresh(
        () => system.confirmPickup(id),
        'Parcel pickup confirmed.'
      );
      break;

    case 'deliver':
      runAndRefresh(
        () => system.confirmDelivery(id),
        'Delivery successfully completed.'
      );
      break;

    // Update staff availability in PostgreSQL
    case 'toggle-availability': {
      runAndRefresh(
        async () => {
          const response = await apiService.getStaff();

          const staff = (response.staff || []).find(
            (s) => String(s.id) === String(id)
          );

          if (!staff) {
            throw new Error('Staff member not found');
          }

          const nowAvailable = !staff.is_available;

          await apiService.updateStaff(staff.id, {
            name: staff.name,
            email: staff.email,
            phone: staff.phone,
            role: staff.role,
            is_available: nowAvailable
          });

          return `${staff.name} is now ${
            nowAvailable ? 'available' : 'unavailable'
          }.`;
        },
        (message) => message
      );

      break;
    }

    
case 'remove-staff': {
  runAndRefresh(
    async () => {
      // Retrieve staff from PostgreSQL
      const response = await apiService.getStaff();

      const staff = (response.staff || []).find(
        (s) => String(s.id) === String(id)
      );

      if (!staff) {
        throw new Error('Staff member not found.');
      }

      // Ask for confirmation before deleting
      if (!confirmed(`Permanently remove ${staff.name}?`)) {
        return null;
      }

      // Delete staff from PostgreSQL
      await apiService.deleteStaff(staff.id);

      return `${staff.name} removed successfully.`;
    },
    (message) => message
  );

  break;
}


    default:
      console.warn(`Unknown action: ${action}`);
  }
}

/** Form handlers and success messages. */
const FORM_HANDLERS = Object.freeze({
 
'create-request': [
  async (v) => {
    const customerName = String(v.name || '').trim();
    const deliveryAddress = String(v.deliveryAddress || '').trim();

    if (!customerName || !deliveryAddress) {
      throw new Error('Customer name and delivery address are required.');
    }

    const response = await apiService.createDelivery({
      customer_name: customerName,
      delivery_address: deliveryAddress,
      status: 'pending'
    });

    return response.delivery;
  },
  (r) => `Delivery request #${r.id} created successfully.`,
],


  
'edit-request': [
  async (v, id) => {
    const customerName = String(v.customer_name || '').trim();
    const deliveryAddress = String(v.delivery_address || '').trim();

    if (!customerName || !deliveryAddress) {
      throw new Error('Customer name and delivery address are required.');
    }

    return await apiService.updateDelivery(id, {
      customer_name: customerName,
      delivery_address: deliveryAddress,
      status: v.status
    });
  },
  () => 'Delivery request updated successfully.',
],


  'quote': [
    (v, id) => system.prepareQuote(id, v),
    () => 'Quote saved and ready for the customer to accept or decline.',
  ],

  
  'assign': [
    async (v, id) => {
      if (!v.staffId) {
        throw new Error('Please select a delivery staff member.');
      }

      await apiService.createAssignment({
        delivery_id: Number(id),
        staff_id: Number(v.staffId)
      });

      return 'Delivery staff assigned successfully.';
    },
    (message) => message,
  ],


  'reassign': [
    async (v, id) => {
      if (!v.staffId) {
        throw new Error('Please select a new delivery staff member.');
      }

      await apiService.updateAssignment(Number(id), {
        staff_id: Number(v.staffId)
      });

      return 'Delivery staff reassigned successfully.';
    },
    (message) => message,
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
  async (v) => {
    if (!v.name?.trim() || !v.email?.trim()) {
      throw new Error('Name and email are required.');
    }

    const response = await apiService.createStaff({
      name: v.name.trim(),
      email: v.email.trim(),
      phone: v.phone?.trim() || null,
      role: v.role || 'delivery',
      is_available: v.available === 'yes'
    });

    return response.staff;
  },
  (staff) => `${staff.name} added successfully.`,
],


});

/** Handles modal form submissions. */
async function submitActiveForm(event) {
  const form = event.target;

  if (form.id !== 'activeForm') return;

  event.preventDefault();

  const handler = FORM_HANDLERS[form.dataset.form];

  if (!handler) return;

  const [operation, message] = handler;

  const formType = form.dataset.form;
  const formId = form.dataset.id;
  const values = formValues(form);

  const succeeded = await runAndRefresh(
    () => operation(values, formId),
    message,
    showFormError
  );

  if (succeeded && formType === 'create-request') {
    showPage('requests');
  }
}
