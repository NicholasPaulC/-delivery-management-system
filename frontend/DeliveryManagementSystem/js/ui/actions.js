'use strict';
function doAction(action, id) {
    try {
        if (action === 'new-request')
            return newRequest();
        if (action === 'close')
            return closeModal();
        if (action === 'view-request')
            return detail(id);
        if (action === 'quote')
            return quoteForm(id);
        if (action === 'edit-request')
            return editForm(id);
        if (action === 'assign')
            return assignForm(id);
        if (action === 'delete-request') {
            if (!confirm('Delete this unquoted request?'))
                return;
            system.removeRequest(id);
            closeModal();
            toast('Request deleted.');
        }
        if (action === 'accept') {
            if (!confirm('Confirm that the customer accepts this quote?'))
                return;
            system.request(id).acceptQuote();
            system.save();
            closeModal();
            toast('Quote accepted. Delivery is ready for allocation.');
        }
        if (action === 'pickup') {
            system.request(id).markPickedUp();
            system.save();
            closeModal();
            toast('Parcel pickup confirmed.');
        }
        if (action === 'payment') {
            if (!confirm('Confirm that payment was received? This demo does not process real payments.'))
                return;
            const r = system.request(id);
            r.recordPayment(system.worker(r.staffId));
            system.save();
            closeModal();
            toast('Payment recorded (simulated).');
        }
        if (action === 'deliver') {
            system.request(id).markDelivered();
            system.save();
            closeModal();
            toast('Delivery successfully completed.');
        }
        render();
    }
    catch (e) {
        toast(e.message);
    }
}
function submitActiveForm(event) {
    if (event.target.id !== 'activeForm')
        return;
    event.preventDefault();
    const form = event.target, v = formValues(form), mode = $('#modalEyebrow').textContent;
    try {
        if (mode === 'NEW DELIVERY') {
            system.createRequest(v);
            closeModal();
            showPage('requests');
            toast('Delivery request created.');
            return;
        }
        if (mode === 'COST ESTIMATE') {
            system.officeStaff.prepareQuote(system.request(form.dataset.id), v.amount, v.pickupEstimate, v.deliveryEstimate);
            system.save();
            closeModal();
            toast('Quote prepared and ready for acceptance.');
        }
        if (mode === 'EDIT REQUEST') {
            system.updateRequest(form.dataset.id, v);
            closeModal();
            toast('Delivery request updated.');
        }
        if (mode === 'STAFF ALLOCATION') {
            system.scheduler.assign(system.request(form.dataset.id), v.staffId);
            system.save();
            closeModal();
            toast('Delivery staff assigned.');
        }
        render();
    }
    catch (e) {
        errorInForm(e.message);
    }
}
