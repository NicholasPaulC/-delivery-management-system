'use strict';

/**
 * @fileoverview DeliveryManagementSystem is the single entry point used by
 * the user interface (Facade pattern) and exists only once (Singleton).
 * It validates raw form input, delegates the work to the domain and service
 * classes, and saves the result.
 */

/** Facade and Singleton coordinating every business operation. */
class DeliveryManagementSystem {
  /** @type {?DeliveryManagementSystem} */
  static #instance = null;

  /** True only while getInstance() is creating the instance. */
  static #creating = false;

  /**
   * Returns the one system instance, creating it on first use (bootstrap).
   * @return {!DeliveryManagementSystem} The system.
   */
  static getInstance() {
    if (!DeliveryManagementSystem.#instance) {
      DeliveryManagementSystem.#creating = true;
      try {
        DeliveryManagementSystem.#instance = new DeliveryManagementSystem(
          DataStore.load(),
        );
      } finally {
        DeliveryManagementSystem.#creating = false;
      }
    }
    return DeliveryManagementSystem.#instance;
  }

  /**
   * Restores the demo data. The same instance is kept; only its data and
   * services are rebuilt.
   */
  static resetDemo() {
    DataStore.clear();
    DeliveryManagementSystem.getInstance().initialise(DataStore.load());
  }

  /**
   * Private by convention: use DeliveryManagementSystem.getInstance().
   * @param {!DataStore} store Loaded data.
   */
  constructor(store) {
    if (!DeliveryManagementSystem.#creating) {
      throw new Error('Use DeliveryManagementSystem.getInstance().');
    }
    this.initialise(store);
  }

  /**
   * Bootstrap: creates the services in dependency order.
   * @param {!DataStore} store Loaded data.
   */
  initialise(store) {
    this.store = store;
    this.officeStaff = new OfficeStaff('Office Staff');
    this.scheduler = new DeliveryScheduler(store);
    this.statistics = new DeliveryStatistics(store);
  }

  // ----- Queries used by the views -----

  /** @return {!Array<!DeliveryRequest>} All requests, newest first. */
  get requests() {
    return this.store.requests;
  }

  /** @return {!Array<!DeliveryStaff>} All delivery staff (incl. former). */
  get staff() {
    return this.store.staff;
  }

  /**
   * @param {string} id Tracking ID.
   * @return {!DeliveryRequest} The request.
   */
  request(id) {
    return this.store.findRequest(id);
  }

  /**
   * @param {?string} id Customer ID.
   * @return {?Customer} The customer.
   */
  customer(id) {
    return this.store.findCustomer(id);
  }

  /**
   * @param {?string} id Staff ID.
   * @return {?DeliveryStaff} The staff member.
   */
  worker(id) {
    return this.store.findStaff(id);
  }

  // ----- Business area 1: delivery requests -----

  /**
   * Validates form input and logs a new delivery request.
   * @param {!Object<string, string>} values Raw form values.
   * @return {!DeliveryRequest} The new request.
   */
  createRequest(values) {
    const name = Validator.name(values.name, 'Customer name');
    const phone = Validator.phone(values.phone);
    const email = Validator.optionalEmail(values.email);
    const details = DeliveryManagementSystem.requestDetails(values);
    const customer = this.store.findOrAddCustomer(name, phone, email);
    const request = this.officeStaff.logRequest(customer, details);
    this.store.addRequest(request);
    this.store.save();
    return request;
  }

  /**
   * Changes the details of a request that has not been quoted yet.
   * @param {string} id Tracking ID.
   * @param {!Object<string, string>} values Raw form values.
   */
  updateRequest(id, values) {
    const request = this.request(id);
    request.updateDetails(DeliveryManagementSystem.requestDetails(values));
    this.store.save();
  }

  /**
   * Deletes a request that has not been quoted yet.
   * @param {string} id Tracking ID.
   */
  removeRequest(id) {
    this.request(id).requireStatus(
      ['requested'],
      'Only requests without a quote can be deleted.',
    );
    this.store.removeRequest(id);
    this.store.save();
  }

  /**
   * Validates the address, parcel and notes fields shared by create and edit.
   * @param {!Object<string, string>} values Raw form values.
   * @return {{pickupAddress: string, deliveryAddress: string,
   *     parcel: !Parcel, notes: string}} Clean details.
   */
  static requestDetails(values) {
    const addresses = Validator.addresses(
      values.pickupAddress,
      values.deliveryAddress,
    );
    const parcel = Validator.parcel(values.description, values.count);
    const notes = String(values.notes ?? '').trim();
    if (notes.length > 300) {
      throw new ValidationError('Special instructions must be 300 characters or fewer.');
    }
    return {
      ...addresses,
      parcel: new Parcel(parcel.description, parcel.count),
      notes,
    };
  }

  // ----- Business area 2: quotes and customer decision -----

  /**
   * Prepares or revises the quote for a request.
   * @param {string} id Tracking ID.
   * @param {!Object<string, string>} values Raw form values.
   * @return {!Quote} The new quote.
   */
  prepareQuote(id, values) {
    const request = this.request(id);
    const amount = Validator.amount(values.amount);
    const dates = Validator.quoteDates(
      values.pickupEstimate,
      values.deliveryEstimate,
    );
    const quote = this.officeStaff.prepareQuote(
      request,
      amount,
      dates.pickupEstimate,
      dates.deliveryEstimate,
    );
    this.store.save();
    return quote;
  }

  /**
   * Records the customer's decision on the quote.
   * @param {string} id Tracking ID.
   * @param {boolean} accepted True to accept, false to decline.
   */
  recordQuoteDecision(id, accepted) {
    const request = this.request(id);
    const customer = this.customer(request.customerId);
    if (accepted) {
      customer.acceptQuote(request);
    } else {
      customer.declineQuote(request);
    }
    this.store.save();
  }

  // ----- Business area 3: staff allocation -----

  /** @return {!Array<!DeliveryStaff>} Staff who can be assigned now. */
  availableStaff() {
    return this.scheduler.availableStaff();
  }

  /**
   * Assigns delivery staff to an accepted request.
   * @param {string} id Tracking ID.
   * @param {string} staffId Chosen staff ID.
   * @return {!DeliveryStaff} The assigned staff member.
   */
  assignStaff(id, staffId) {
    const staff = this.scheduler.assign(this.request(id), staffId);
    this.store.save();
    return staff;
  }

  // ----- Business area 4: pickup, payment and delivery -----

  /**
   * @param {string} id Tracking ID.
   * @return {!DeliveryStaff} The staff member assigned to the request.
   */
  assignedStaff(id) {
    const request = this.request(id);
    const staff = this.worker(request.staffId);
    if (!staff) {
      throw new ValidationError('No delivery staff is assigned to this request.');
    }
    return staff;
  }

  /** @param {string} id Tracking ID. */
  confirmPickup(id) {
    this.assignedStaff(id).confirmPickup(this.request(id));
    this.store.save();
  }

  /**
   * @param {string} id Tracking ID.
   * @param {string} method "cash" or "card".
   * @return {!Payment} The recorded payment.
   */
  recordPayment(id, method) {
    const payment = this.assignedStaff(id).collectPayment(this.request(id), method);
    this.store.save();
    return payment;
  }

  /** @param {string} id Tracking ID. */
  confirmDelivery(id) {
    this.assignedStaff(id).confirmDelivery(this.request(id));
    this.store.save();
  }

  /**
   * @param {string} id Tracking ID.
   * @param {string} reason Raw reason text.
   */
  reportFailedDelivery(id, reason) {
    this.assignedStaff(id).reportFailedDelivery(
      this.request(id),
      Validator.reason(reason),
    );
    this.store.save();
  }

  // ----- Business area 5: staff availability management -----

  /**
   * Adds a new delivery staff member.
   * @param {!Object<string, string>} values Raw form values.
   * @return {!DeliveryStaff} The new staff member.
   */
  addStaff(values) {
    const name = Validator.name(values.name, 'Staff name');
    const phone = Validator.phone(values.phone);
    const digits = phone.replace(/\D/g, '');
    if (this.staff.some((s) => s.active && s.phone.replace(/\D/g, '') === digits)) {
      throw new ValidationError('Another active staff member already uses this phone number.');
    }
    const staff = new DeliveryStaff(
      shortId('STA'),
      name,
      phone,
      values.available === 'yes',
    );
    this.store.addStaff(staff);
    this.store.save();
    return staff;
  }

  /**
   * Turns a staff member's availability on or off.
   * @param {string} staffId Staff ID.
   * @param {boolean} available New availability.
   */
  setStaffAvailability(staffId, available) {
    const staff = this.worker(staffId);
    if (!staff || !staff.active) {
      throw new ValidationError('This staff member is no longer employed.');
    }
    staff.availability.setAvailable(available);
    this.store.save();
  }

  /**
   * Removes a staff member who has left. Their record is kept (inactive) so
   * past deliveries and statistics stay correct.
   * @param {string} staffId Staff ID.
   */
  removeStaff(staffId) {
    const staff = this.worker(staffId);
    if (!staff || !staff.active) {
      throw new ValidationError('This staff member has already been removed.');
    }
    if (this.scheduler.isBusy(staff)) {
      throw new ValidationError(
        `${staff.name} still has an unfinished delivery. Complete it first.`,
      );
    }
    staff.active = false;
    staff.availability.setAvailable(false);
    this.store.save();
  }

  /**
   * @param {!DeliveryStaff} staff Staff member.
   * @return {boolean} True when the staff member has an unfinished job.
   */
  isStaffBusy(staff) {
    return this.scheduler.isBusy(staff);
  }

  // ----- Business area 6: delivery statistics -----

  /**
   * @param {string} period Key of PERIODS.
   * @param {string} staffId Staff ID or "all".
   * @return {!Object} Summary from DeliveryStatistics.
   */
  deliveryStatistics(period, staffId) {
    return this.statistics.summary(period, staffId);
  }
}
