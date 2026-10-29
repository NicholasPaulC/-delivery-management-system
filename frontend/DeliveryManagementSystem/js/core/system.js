'use strict';
class DeliveryManagementSystem {
    constructor(data) {
        const initial = data || createDemo();
        this.customers = initial.customers.map(c => Object.assign(new Customer(), c));
        this.staff = initial.staff.map(s => Object.assign(new DeliveryStaff(), s, { availability: Object.assign(new StaffAvailability(), s.availability) }));
        this.requests = initial.requests.map(r => Object.assign(new DeliveryRequest({}), r));
        this.officeStaff = new OfficeStaff('Office Staff');
        this.scheduler = new DeliveryScheduler(this);
    }
    save() { saveData({ customers: this.customers, staff: this.staff, requests: this.requests }); }
    customer(id) { return this.customers.find(c => c.id === id); }
    worker(id) { return this.staff.find(s => s.id === id); }
    request(id) { const r = this.requests.find(r => r.id === id); if (!r)
        throw Error('Delivery request not found.'); return r; }
    createRequest(values) {
        const name = values.name.trim(), phone = values.phone.trim(), email = values.email.trim();
        if (name.length < 2)
            throw Error('Customer name must contain at least 2 characters.');
        if (!/^[+\d\s()-]{8,20}$/.test(phone))
            throw Error('Enter a valid phone number (at least 8 digits/characters).');
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
            throw Error('Enter a valid customer email address.');
        if (values.pickupAddress.trim().length < 5 || values.deliveryAddress.trim().length < 5)
            throw Error('Enter complete pickup and delivery addresses.');
        if (values.pickupAddress.trim().toLowerCase() === values.deliveryAddress.trim().toLowerCase())
            throw Error('Pickup and delivery addresses must be different.');
        if (values.description.trim().length < 3)
            throw Error('Describe the parcel (at least 3 characters).');
        const count = Number(values.count);
        if (!Number.isInteger(count) || count < 1 || count > 50)
            throw Error('Parcel count must be between 1 and 50.');
        const existing = this.customers.find(c => c.phone === phone && c.name.toLowerCase() === name.toLowerCase());
        let customer = existing;
        if (!customer) {
            customer = new Customer(shortId('CUS'), name, phone, email);
            this.customers.push(customer);
        }
        const req = new DeliveryRequest({ id: shortId('DEL'), customerId: customer.id,
            pickupAddress: values.pickupAddress.trim(), deliveryAddress: values.deliveryAddress.trim(),
            parcel: new Parcel(values.description.trim(), count), notes: values.notes.trim() });
        this.requests.unshift(req);
        this.save();
        return req;
    }
    updateRequest(id, values) {
        const request = this.request(id);
        if (request.status !== 'requested')
            throw Error('Only unquoted requests can be edited.');
        if (values.pickupAddress.trim().length < 5 || values.deliveryAddress.trim().length < 5 || values.pickupAddress.trim() === values.deliveryAddress.trim())
            throw Error('Enter valid, different pickup and delivery addresses.');
        if (values.description.trim().length < 3 || !Number.isInteger(Number(values.count)) || Number(values.count) < 1 || Number(values.count) > 50)
            throw Error('Enter a parcel description and valid quantity (1–50).');
        Object.assign(request, { pickupAddress: values.pickupAddress.trim(), deliveryAddress: values.deliveryAddress.trim(), parcel: new Parcel(values.description.trim(), Number(values.count)), notes: values.notes.trim() });
        this.save();
    }
    removeRequest(id) { const request = this.request(id); if (request.status !== 'requested')
        throw Error('Only unquoted requests can be removed.'); this.requests = this.requests.filter(r => r.id !== id); this.save(); }
}
