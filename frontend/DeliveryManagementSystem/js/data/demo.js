'use strict';
function createDemo() {
    const customers = [new Customer('CUS-A01', 'Rob', '0412 345 678', 'olivia@example.com'), new Customer('CUS-A02', 'Bob', '0401 223 344', 'james@example.com'), new Customer('CUS-A03', 'Mia Chen', '0423 115 900', 'mia@example.com'), new Customer('CUS-A04', 'Ethan Parker', '0415 670 123', 'ethan@example.com'), new Customer('CUS-A05', 'Sophie Martin', '0427 660 110', 'sophie@example.com')];
    const staff = [new DeliveryStaff('STA-101', 'Marcus Lee', '0411 100 111', true), new DeliveryStaff('STA-102', 'Jad Mashtoub', '0411 100 222', true), new DeliveryStaff('STA-103', 'Daniel Nguyen', '0411 100 333', false), new DeliveryStaff('STA-104', 'Jad', '0411 100 444', true)];
    const examples = [
        ['123456', 'CUS-A01', 'Fitzroy VIC 3065', 'Richmond VIC 3121', 'Documents', 1, 'delivered', 'STA-101', 42, -1],
        ['34234234', 'CUS-A02', 'Carlton VIC 3053', 'South Yarra VIC 3141', 'Small parcel', 2, 'picked_up', 'STA-102', 65, 0],
        
    ];
    const requests = examples.map(([id, customerId, pickupAddress, deliveryAddress, description, count, status, staffId, amount, offset]) => {
        const r = new DeliveryRequest({ id, customerId, pickupAddress, deliveryAddress, parcel: new Parcel(description, count), notes: '', createdAt: `${dateISO(offset)}T09:00:00` });
        if (status !== 'requested') {
            r.quote = new Quote(`Q-${id}`, amount, dateISO(offset), dateISO(offset + 1), 'Office Staff');
            r.status = 'quoted';
        }
        if (['accepted', 'assigned', 'picked_up', 'delivered'].includes(status)) {
            r.quote.acceptedAt = `${dateISO(offset)}T10:00:00`;
            r.status = 'accepted';
        }
        if (staffId) {
            r.staffId = staffId;
            r.status = 'assigned';
        }
        if (['picked_up', 'delivered'].includes(status)) {
            r.status = 'picked_up';
            r.pickedUpAt = `${dateISO(offset)}T11:00:00`;
        }
        if (status === 'delivered') {
            r.payment = new Payment(amount, staff.find(s => s.id === staffId)?.name || 'Delivery Staff');
            r.status = 'delivered';
            r.deliveredAt = `${dateISO(offset)}T15:00:00`;
        }
        return r;
    });
    return { customers, staff, requests };
}
