'use strict';

/**
 * @fileoverview Example data loaded on first run (and by "Reset demo") so
 * every screen has realistic content to demonstrate.
 */

/**
 * Builds the demo customers, staff and requests.
 * @return {{customers: !Array<!Customer>, staff: !Array<!DeliveryStaff>,
 *     requests: !Array<!DeliveryRequest>}} Demo records.
 */
function createDemoData() {
  const customers = [
    new Customer('CUS-A01', 'Olivia Bennett', '0412 345 678', 'olivia@example.com'),
    new Customer('CUS-A02', 'James Walker', '0401 223 344', 'james@example.com'),
    new Customer('CUS-A03', 'Mia Chen', '0423 115 900', 'mia@example.com'),
    new Customer('CUS-A04', 'Ethan Parker', '0415 670 123', ''),
    new Customer('CUS-A05', 'Sophie Martin', '0427 660 110', 'sophie@example.com'),
  ];
  const staff = [
    new DeliveryStaff('STA-101', 'Marcus Lee', '0411 100 111', true),
    new DeliveryStaff('STA-102', 'Priya Sharma', '0411 100 222', true),
    new DeliveryStaff('STA-103', 'Daniel Nguyen', '0411 100 333', false),
    new DeliveryStaff('STA-104', 'Hannah Wilson', '0411 100 444', true),
  ];

  // [id, customer, pickup, destination, parcel, count, status, staff,
  //  amount, days ago, payment method, failure reason]
  const examples = [
    ['DEL-7Q2LM', 'CUS-A03', '12 Lygon St, Carlton VIC 3053',
      '8 Chapel St, Windsor VIC 3181', 'Documents', 1, 'requested',
      null, 0, 0],
    ['DEL-5RTX8', 'CUS-A04', '40 High St, Northcote VIC 3070',
      '15 Bay St, Brighton VIC 3186', 'Framed artwork', 1, 'quoted',
      null, 58, 0],
    ['DEL-K3P9D', 'CUS-A05', '3 Main St, Box Hill VIC 3128',
      '77 Sydney Rd, Brunswick VIC 3056', 'Books', 3, 'accepted',
      null, 46, 1],
    ['DEL-W8N4C', 'CUS-A01', '21 Smith St, Fitzroy VIC 3065',
      '9 Church St, Richmond VIC 3121', 'Small parcel', 2, 'assigned',
      'STA-101', 35, 1],
    ['DEL-H6V2B', 'CUS-A02', '5 Elgin St, Carlton VIC 3053',
      '60 Toorak Rd, South Yarra VIC 3141', 'Laptop', 1, 'picked_up',
      'STA-102', 65, 0, 'card'],
    ['DEL-B2J7F', 'CUS-A01', '21 Smith St, Fitzroy VIC 3065',
      '14 Acland St, St Kilda VIC 3182', 'Documents', 1, 'delivered',
      'STA-101', 42, 0, 'cash'],
    ['DEL-M9C3K', 'CUS-A03', '12 Lygon St, Carlton VIC 3053',
      '2 Station St, Footscray VIC 3011', 'Clothing', 2, 'delivered',
      'STA-102', 38, 2, 'card'],
    ['DEL-T4F6Q', 'CUS-A05', '3 Main St, Box Hill VIC 3128',
      '10 Bridge Rd, Richmond VIC 3121', 'Kitchenware', 1, 'failed',
      'STA-104', 51, 4, 'card', 'Recipient not home after two attempts'],
    ['DEL-P1Z8R', 'CUS-A02', '5 Elgin St, Carlton VIC 3053',
      '31 Glenferrie Rd, Hawthorn VIC 3122', 'Small parcel', 1,
      'delivered', 'STA-101', 29, 12, 'cash'],
    ['DEL-C7Y5N', 'CUS-A04', '40 High St, Northcote VIC 3070',
      '6 Puckle St, Moonee Ponds VIC 3039', 'Electronics', 1, 'delivered',
      'STA-104', 74, 25, 'card'],
    ['DEL-G3D1S', 'CUS-A01', '21 Smith St, Fitzroy VIC 3065',
      '88 Nicholson St, Coburg VIC 3058', 'Documents', 1, 'failed',
      'STA-103', 33, 41, 'cash', 'Wrong delivery address supplied'],
    ['DEL-L5X9A', 'CUS-A03', '12 Lygon St, Carlton VIC 3053',
      '19 Pakington St, Geelong West VIC 3218', 'Furniture parts', 4,
      'delivered', 'STA-103', 120, 96, 'card'],
    ['DEL-R8K2E', 'CUS-A05', '3 Main St, Box Hill VIC 3128',
      '50 Burke Rd, Camberwell VIC 3124', 'Books', 2, 'delivered',
      'STA-102', 44, 205, 'cash'],
  ];

  const requests = examples.map(
    ([id, customerId, pickupAddress, deliveryAddress, description, count,
      status, staffId, amount, daysAgo, method, failureReason]) =>
      buildDemoRequest({
        id, customerId, pickupAddress, deliveryAddress, description, count,
        status, staffId, amount, daysAgo, method, failureReason,
        staffName: staff.find((s) => s.id === staffId)?.name,
      }),
  );
  return { customers, staff, requests };
}

/**
 * Creates one demo request already advanced to the given status.
 * Timestamps are set directly so that history spreads over past dates.
 * @param {!Object} spec Values from the examples table above.
 * @return {!DeliveryRequest} The demo request.
 */
function buildDemoRequest(spec) {
  const day = dateISO(-spec.daysAgo);
  const request = new DeliveryRequest({
    id: spec.id,
    customerId: spec.customerId,
    pickupAddress: spec.pickupAddress,
    deliveryAddress: spec.deliveryAddress,
    parcel: new Parcel(spec.description, spec.count),
    notes: '',
    createdAt: `${day}T09:00:00`,
  });
  if (spec.status === 'requested') return request;

  request.quote = new Quote(`Q-${spec.id.slice(4)}`, spec.amount, day,
    dateISO(-spec.daysAgo + 1), 'Office Staff');
  request.status = 'quoted';
  if (spec.status === 'quoted') return request;

  request.quote.decision = 'accepted';
  request.quote.decidedAt = `${day}T09:30:00`;
  request.status = 'accepted';
  if (spec.status === 'accepted') return request;

  request.staffId = spec.staffId;
  request.status = 'assigned';
  if (spec.status === 'assigned') return request;

  request.status = 'picked_up';
  request.pickedUpAt = `${day}T11:00:00`;
  request.payment = new Payment(`PAY-${spec.id.slice(4)}`, spec.amount,
    spec.method, spec.staffName, `${day}T11:05:00`);
  if (spec.status === 'delivered') {
    request.status = 'delivered';
    request.deliveredAt = `${day}T15:00:00`;
  } else if (spec.status === 'failed') {
    request.status = 'failed';
    request.failedAt = `${day}T15:00:00`;
    request.failureReason = spec.failureReason;
  }
  return request;
}
