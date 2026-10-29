'use strict';

/**
 * @fileoverview The delivery job and the records attached to it:
 * parcel, quote and payment.
 */

/** Physical details of what is being delivered (data holder). */
class Parcel {
  /**
   * @param {string} description What is being sent.
   * @param {number} count Number of parcels (1 to 50).
   */
  constructor(description, count) {
    this.description = description;
    this.count = count;
  }

  /**
   * @param {!Object} data Saved parcel data.
   * @return {!Parcel} Restored parcel.
   */
  static fromJSON(data) {
    return new Parcel(data.description, data.count);
  }
}

/** Price and estimated dates offered to a customer for one request. */
class Quote {
  /**
   * @param {string} id Quote identifier.
   * @param {number} amount Cost in dollars.
   * @param {string} pickupEstimate Estimated pickup date (YYYY-MM-DD).
   * @param {string} deliveryEstimate Estimated delivery date (YYYY-MM-DD).
   * @param {string} preparedBy Name of the office staff member.
   */
  constructor(id, amount, pickupEstimate, deliveryEstimate, preparedBy) {
    this.id = id;
    this.amount = amount;
    this.pickupEstimate = pickupEstimate;
    this.deliveryEstimate = deliveryEstimate;
    this.preparedBy = preparedBy;
    /** @type {string} One of "pending", "accepted" or "declined". */
    this.decision = 'pending';
    /** @type {?string} When the customer decided (ISO date-time). */
    this.decidedAt = null;
  }

  /** Records the customer's acceptance. */
  accept() {
    this.decide('accepted');
  }

  /** Records that the customer declined. */
  decline() {
    this.decide('declined');
  }

  /**
   * @param {string} decision "accepted" or "declined".
   * @throws {ValidationError} When a decision was already recorded.
   */
  decide(decision) {
    if (this.decision !== 'pending') {
      throw new ValidationError(`This quote was already ${this.decision}.`);
    }
    this.decision = decision;
    this.decidedAt = new Date().toISOString();
  }

  /** @return {boolean} True when the request may go on to scheduling. */
  allowsScheduling() {
    return this.decision === 'accepted';
  }

  /**
   * @param {!Object} data Saved quote data.
   * @return {!Quote} Restored quote.
   */
  static fromJSON(data) {
    const quote = new Quote(
      data.id,
      data.amount,
      data.pickupEstimate,
      data.deliveryEstimate,
      data.preparedBy,
    );
    quote.decision = data.decision ?? 'pending';
    quote.decidedAt = data.decidedAt ?? null;
    return quote;
  }
}

/** Record of a (simulated) payment collected for a delivery. */
class Payment {
  /**
   * @param {string} id Payment identifier.
   * @param {number} amount Amount received in dollars.
   * @param {string} method "cash" or "card".
   * @param {string} receivedBy Name of the delivery staff member.
   * @param {?string=} receivedAt When it was received (ISO date-time).
   */
  constructor(id, amount, method, receivedBy, receivedAt = null) {
    this.id = id;
    this.amount = amount;
    this.method = method;
    this.receivedBy = receivedBy;
    this.receivedAt = receivedAt || new Date().toISOString();
  }

  /**
   * @param {!Object} data Saved payment data.
   * @return {!Payment} Restored payment.
   */
  static fromJSON(data) {
    return new Payment(
      data.id,
      data.amount,
      data.method ?? 'cash',
      data.receivedBy,
      data.receivedAt,
    );
  }
}

/**
 * The central record for one delivery job. It owns the lifecycle status and
 * refuses any change that would break the workflow
 * (Request → Quote → Accept → Assign → Pick up/Pay → Deliver or Fail).
 */
class DeliveryRequest {
  /**
   * @param {{id: string, customerId: string, pickupAddress: string,
   *     deliveryAddress: string, parcel: !Parcel, notes?: string,
   *     createdAt?: string}} details Request details.
   */
  constructor({ id, customerId, pickupAddress, deliveryAddress, parcel, notes,
    createdAt }) {
    /** Unique tracking ID given to the customer. */
    this.id = id;
    this.customerId = customerId;
    this.pickupAddress = pickupAddress;
    this.deliveryAddress = deliveryAddress;
    this.parcel = parcel;
    this.notes = notes || '';
    this.createdAt = createdAt || new Date().toISOString();
    this.status = 'requested';
    /** @type {?Quote} */
    this.quote = null;
    /** @type {?string} */
    this.staffId = null;
    /** @type {?Payment} */
    this.payment = null;
    this.pickedUpAt = null;
    this.deliveredAt = null;
    this.failedAt = null;
    this.failureReason = '';
  }

  /** @return {boolean} True when the job is finished. */
  isClosed() {
    return CLOSED_STATUSES.includes(this.status);
  }

  /**
   * Throws unless the request is in one of the given statuses.
   * @param {!Array<string>} allowed Allowed statuses.
   * @param {string} message Error shown to the user.
   */
  requireStatus(allowed, message) {
    if (!allowed.includes(this.status)) {
      throw new ValidationError(message);
    }
  }

  /**
   * Updates editable details. Only allowed before a quote exists.
   * @param {{pickupAddress: string, deliveryAddress: string,
   *     parcel: !Parcel, notes: string}} details Validated details.
   */
  updateDetails(details) {
    this.requireStatus(['requested'], 'Only requests without a quote can be edited.');
    this.pickupAddress = details.pickupAddress;
    this.deliveryAddress = details.deliveryAddress;
    this.parcel = details.parcel;
    this.notes = details.notes;
  }

  /** @param {!Quote} quote New or revised quote. */
  attachQuote(quote) {
    this.requireStatus(
      ['requested', 'quoted'],
      'A quote can only be prepared before the customer has decided.',
    );
    this.quote = quote;
    this.status = 'quoted';
  }

  /** @param {boolean} accepted True to accept, false to decline. */
  recordQuoteDecision(accepted) {
    this.requireStatus(['quoted'], 'Prepare a quote before recording a decision.');
    if (accepted) {
      this.quote.accept();
      this.status = 'accepted';
    } else {
      this.quote.decline();
      this.status = 'declined';
    }
  }

  /** @param {!DeliveryStaff} staff Staff member to allocate. */
  assignStaff(staff) {
    this.requireStatus(
      ['accepted'],
      'The customer must accept the quote before staff can be assigned.',
    );
    if (!this.quote?.allowsScheduling()) {
      throw new ValidationError('The quote has not been accepted.');
    }
    this.staffId = staff.id;
    this.status = 'assigned';
  }

  /** Marks the parcel as collected from the pickup address. */
  markPickedUp() {
    this.requireStatus(['assigned'], 'Assign delivery staff before pickup.');
    this.status = 'picked_up';
    this.pickedUpAt = new Date().toISOString();
  }

  /** @param {!Payment} payment Payment collected at pickup. */
  attachPayment(payment) {
    this.requireStatus(
      ['picked_up'],
      'The parcel must be picked up before payment is recorded.',
    );
    if (this.payment) {
      throw new ValidationError('Payment has already been recorded.');
    }
    this.payment = payment;
  }

  /** Marks the parcel as delivered to the destination. */
  markDelivered() {
    this.requireStatus(['picked_up'], 'The parcel has not been picked up yet.');
    if (!this.payment) {
      throw new ValidationError('Record the payment before marking delivered.');
    }
    this.status = 'delivered';
    this.deliveredAt = new Date().toISOString();
  }

  /** @param {string} reason Why the delivery could not be completed. */
  markFailed(reason) {
    this.requireStatus(['picked_up'], 'Only picked-up parcels can fail delivery.');
    this.status = 'failed';
    this.failedAt = new Date().toISOString();
    this.failureReason = reason;
  }

  /**
   * Rebuilds a request, including its quote, parcel and payment objects,
   * from saved JSON so that their methods work after a page reload.
   * @param {!Object} data Saved request data.
   * @return {!DeliveryRequest} Restored request.
   */
  static fromJSON(data) {
    const request = new DeliveryRequest({
      ...data,
      parcel: Parcel.fromJSON(data.parcel),
    });
    Object.assign(request, {
      status: data.status,
      staffId: data.staffId ?? null,
      pickedUpAt: data.pickedUpAt ?? null,
      deliveredAt: data.deliveredAt ?? null,
      failedAt: data.failedAt ?? null,
      failureReason: data.failureReason ?? '',
      quote: data.quote ? Quote.fromJSON(data.quote) : null,
      payment: data.payment ? Payment.fromJSON(data.payment) : null,
    });
    return request;
  }
}
