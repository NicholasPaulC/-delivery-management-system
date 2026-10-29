'use strict';
class Customer {
    constructor(id, name, phone, email) { Object.assign(this, { id, name, phone, email }); }
}
class OfficeStaff {
    constructor(name) { this.name = name; }
    prepareQuote(request, amount, pickupEstimate, deliveryEstimate) {
        if (request.status !== 'requested' && request.status !== 'quoted')
            throw Error('Only new or quoted requests can be quoted.');
        if (!Number.isFinite(Number(amount)) || Number(amount) <= 0)
            throw Error('Enter a quote amount greater than zero.');
        if (!pickupEstimate || !deliveryEstimate || deliveryEstimate < pickupEstimate)
            throw Error('Delivery time must be on or after pickup time.');
        request.quote = new Quote(shortId('Q'), Number(amount), pickupEstimate, deliveryEstimate, this.name);
        request.status = 'quoted';
    }
}
