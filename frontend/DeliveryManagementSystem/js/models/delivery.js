'use strict';
class Quote {
    constructor(id, amount, pickupEstimate, deliveryEstimate, preparedBy) { Object.assign(this, { id, amount, pickupEstimate, deliveryEstimate, preparedBy, acceptedAt: null }); }
    accept() { this.acceptedAt = new Date().toISOString(); }
}
class Parcel {
    constructor(description, count) { this.description = description; this.count = count; }
}
class Payment {
    constructor(amount, receivedBy) { Object.assign(this, { id: shortId('PAY'), amount, receivedBy, receivedAt: new Date().toISOString(), status: 'confirmed' }); }
}
class StaffAvailability {
    constructor(available = true) { this.available = available; }
    canTakeDelivery() { return this.available; }
    setAvailable(value) { this.available = Boolean(value); }
}
class DeliveryStaff {
    constructor(id, name, phone, available = true, active = true) { Object.assign(this, { id, name, phone, active, availability: new StaffAvailability(available) }); }
}
class DeliveryRequest {
    constructor({ id, customerId, pickupAddress, deliveryAddress, parcel, notes, createdAt }) {
        Object.assign(this, { id, customerId, pickupAddress, deliveryAddress, parcel, notes,
            createdAt: createdAt || new Date().toISOString(), status: 'requested', quote: null, staffId: null,
            payment: null, pickedUpAt: null, deliveredAt: null });
    }
    acceptQuote() { if (this.status !== 'quoted' || !this.quote)
        throw Error('Prepare a quote before accepting it.'); this.quote.accept(); this.status = 'accepted'; }
    markPickedUp() { if (this.status !== 'assigned')
        throw Error('Assign delivery staff before pickup.'); this.status = 'picked_up'; this.pickedUpAt = new Date().toISOString(); }
    recordPayment(staff) { if (this.status !== 'picked_up')
        throw Error('The parcel must be picked up before payment is recorded.'); if (this.payment)
        throw Error('Payment is already recorded.'); this.payment = new Payment(this.quote.amount, staff.name); }
    markDelivered() { if (this.status !== 'picked_up' || !this.payment)
        throw Error('Record payment after pickup before marking delivered.'); this.status = 'delivered'; this.deliveredAt = new Date().toISOString(); }
}
