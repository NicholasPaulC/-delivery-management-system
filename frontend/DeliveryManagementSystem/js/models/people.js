'use strict';

/**
 * @fileoverview People in the business domain: customers, office staff and
 * delivery staff (with their availability).
 */

/** A person who needs a parcel delivered. */
class Customer {
  /**
   * @param {string} id Customer identifier, e.g. "CUS-A01".
   * @param {string} name Full name.
   * @param {string} phone Contact phone number.
   * @param {string=} email Optional email address.
   */
  constructor(id, name, phone, email = '') {
    this.id = id;
    this.name = name;
    this.phone = phone;
    this.email = email;
  }

  /**
   * Records that this customer accepts the quote on their request.
   * @param {!DeliveryRequest} request The customer's delivery request.
   */
  acceptQuote(request) {
    this.checkOwns(request);
    request.recordQuoteDecision(true);
  }

  /**
   * Records that this customer declines the quote on their request.
   * @param {!DeliveryRequest} request The customer's delivery request.
   */
  declineQuote(request) {
    this.checkOwns(request);
    request.recordQuoteDecision(false);
  }

  /**
   * Makes sure a request belongs to this customer.
   * @param {!DeliveryRequest} request Request to check.
   * @throws {ValidationError} When the request belongs to someone else.
   */
  checkOwns(request) {
    if (request.customerId !== this.id) {
      throw new ValidationError('This request belongs to a different customer.');
    }
  }

  /**
   * Rebuilds a Customer from saved JSON data.
   * @param {!Object} data Plain object loaded from storage.
   * @return {!Customer} Restored customer.
   */
  static fromJSON(data) {
    return new Customer(data.id, data.name, data.phone, data.email);
  }
}

/** An office employee who logs requests and prepares quotes. */
class OfficeStaff {
  /** @param {string} name Display name of the office staff member. */
  constructor(name) {
    this.name = name;
  }

  /**
   * Logs a new delivery request on behalf of a customer.
   * @param {!Customer} customer Customer the request is for.
   * @param {{pickupAddress: string, deliveryAddress: string,
   *     parcel: !Parcel, notes: string}} details Validated request details.
   * @return {!DeliveryRequest} The new request (status "requested").
   */
  logRequest(customer, details) {
    return new DeliveryRequest({
      id: shortId('DEL'),
      customerId: customer.id,
      pickupAddress: details.pickupAddress,
      deliveryAddress: details.deliveryAddress,
      parcel: details.parcel,
      notes: details.notes,
    });
  }

  /**
   * Prepares (or revises) a quote and attaches it to a request.
   * @param {!DeliveryRequest} request Request to quote.
   * @param {number} amount Validated cost in dollars.
   * @param {string} pickupEstimate Estimated pickup date (YYYY-MM-DD).
   * @param {string} deliveryEstimate Estimated delivery date (YYYY-MM-DD).
   * @return {!Quote} The new quote.
   */
  prepareQuote(request, amount, pickupEstimate, deliveryEstimate) {
    const quote = new Quote(
      shortId('Q'),
      amount,
      pickupEstimate,
      deliveryEstimate,
      this.name,
    );
    request.attachQuote(quote);
    return quote;
  }
}

/** Whether a delivery staff member can currently take new jobs. */
class StaffAvailability {
  /**
   * @param {boolean=} available True when the staff member is on shift.
   * @param {?string=} updatedAt When availability last changed (ISO).
   */
  constructor(available = true, updatedAt = null) {
    this.available = Boolean(available);
    this.updatedAt = updatedAt;
  }

  /** @return {boolean} True when new deliveries can be given. */
  canTakeDelivery() {
    return this.available;
  }

  /** @param {boolean} value New availability. */
  setAvailable(value) {
    this.available = Boolean(value);
    this.updatedAt = new Date().toISOString();
  }

  /**
   * @param {?Object} data Saved availability data.
   * @return {!StaffAvailability} Restored availability.
   */
  static fromJSON(data) {
    return new StaffAvailability(data?.available ?? true, data?.updatedAt ?? null);
  }
}

/** An employee who picks up parcels, collects payment and delivers. */
class DeliveryStaff {
  /**
   * @param {string} id Staff identifier, e.g. "STA-101".
   * @param {string} name Full name.
   * @param {string} phone Contact phone number.
   * @param {boolean=} available Initial availability.
   * @param {boolean=} active False once the staff member has left.
   */
  constructor(id, name, phone, available = true, active = true) {
    this.id = id;
    this.name = name;
    this.phone = phone;
    this.active = active;
    this.availability = new StaffAvailability(available);
  }

  /**
   * Confirms that this staff member has collected the parcel.
   * @param {!DeliveryRequest} request The assigned request.
   */
  confirmPickup(request) {
    this.checkAssigned(request);
    request.markPickedUp();
  }

  /**
   * Records the payment collected at pickup (simulated, no real payment).
   * @param {!DeliveryRequest} request The assigned request.
   * @param {string} method Payment method key ("cash" or "card").
   * @return {!Payment} The recorded payment.
   */
  collectPayment(request, method) {
    this.checkAssigned(request);
    if (!PAYMENT_METHODS[method]) {
      throw new ValidationError('Choose how the customer paid: cash or card.');
    }
    const payment = new Payment(
      shortId('PAY'),
      request.quote.amount,
      method,
      this.name,
    );
    request.attachPayment(payment);
    return payment;
  }

  /**
   * Confirms that the parcel reached its destination.
   * @param {!DeliveryRequest} request The assigned request.
   */
  confirmDelivery(request) {
    this.checkAssigned(request);
    request.markDelivered();
  }

  /**
   * Reports that the parcel could not be delivered.
   * @param {!DeliveryRequest} request The assigned request.
   * @param {string} reason Validated reason for the failure.
   */
  reportFailedDelivery(request, reason) {
    this.checkAssigned(request);
    request.markFailed(reason);
  }

  /**
   * Makes sure a request is assigned to this staff member.
   * @param {!DeliveryRequest} request Request to check.
   * @throws {ValidationError} When it is assigned to someone else.
   */
  checkAssigned(request) {
    if (request.staffId !== this.id) {
      throw new ValidationError(
        `${request.id} is not assigned to ${this.name}.`,
      );
    }
  }

  /**
   * @param {!Object} data Saved staff data.
   * @return {!DeliveryStaff} Restored staff member.
   */
  static fromJSON(data) {
    const staff = new DeliveryStaff(data.id, data.name, data.phone, true, data.active);
    staff.availability = StaffAvailability.fromJSON(data.availability);
    return staff;
  }
}
