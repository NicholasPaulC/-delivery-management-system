'use strict';

/**
 * @fileoverview Persistence layer. DataStore keeps every customer, staff
 * member and delivery request in memory and saves them to the browser's
 * localStorage so data survives a page reload.
 */

/** Repository that owns all business records and their persistence. */
class DataStore {
  /** Key under which data is saved in localStorage. */
  static STORAGE_KEY = 'yowd-dms-v2';

  /**
   * @param {{customers: !Array, staff: !Array, requests: !Array}} data
   *     Initial records (already class instances).
   */
  constructor(data) {
    /** @type {!Array<!Customer>} */
    this.customers = data.customers;
    /** @type {!Array<!DeliveryStaff>} */
    this.staff = data.staff;
    /** @type {!Array<!DeliveryRequest>} */
    this.requests = data.requests;
  }

  /**
   * Loads saved data, or falls back to the demo data on first run or when
   * the saved data cannot be read.
   * @return {!DataStore} A ready-to-use store.
   */
  static load() {
    try {
      const raw = localStorage.getItem(DataStore.STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        return new DataStore({
          customers: saved.customers.map(Customer.fromJSON),
          staff: saved.staff.map(DeliveryStaff.fromJSON),
          requests: saved.requests.map(DeliveryRequest.fromJSON),
        });
      }
    } catch (error) {
      console.warn('Saved data could not be loaded; using demo data.', error);
    }
    return new DataStore(createDemoData());
  }

  /** Removes saved data so the next load starts from the demo data. */
  static clear() {
    try {
      localStorage.removeItem(DataStore.STORAGE_KEY);
    } catch (error) {
      console.warn('Saved data could not be cleared.', error);
    }
  }

  /** Writes all records to localStorage. */
  save() {
    try {
      localStorage.setItem(
        DataStore.STORAGE_KEY,
        JSON.stringify({
          customers: this.customers,
          staff: this.staff,
          requests: this.requests,
        }),
      );
    } catch (error) {
      console.warn('Data could not be saved in this browser.', error);
    }
  }

  /**
   * @param {?string} id Customer ID.
   * @return {?Customer} The customer, or undefined.
   */
  findCustomer(id) {
    return this.customers.find((customer) => customer.id === id);
  }

  /**
   * Returns the existing customer with this name and phone, or adds a new one.
   * @param {string} name Validated name.
   * @param {string} phone Validated phone.
   * @param {string} email Validated email (may be empty).
   * @return {!Customer} Existing or new customer.
   */
  findOrAddCustomer(name, phone, email) {
    const digits = phone.replace(/\D/g, '');
    const existing = this.customers.find(
      (customer) =>
        customer.phone.replace(/\D/g, '') === digits &&
        customer.name.toLowerCase() === name.toLowerCase(),
    );
    if (existing) {
      if (email) existing.email = email;
      return existing;
    }
    const customer = new Customer(shortId('CUS'), name, phone, email);
    this.customers.push(customer);
    return customer;
  }

  /**
   * @param {?string} id Staff ID.
   * @return {?DeliveryStaff} The staff member, or undefined.
   */
  findStaff(id) {
    return this.staff.find((staff) => staff.id === id);
  }

  /** @param {!DeliveryStaff} staff New staff member. */
  addStaff(staff) {
    this.staff.push(staff);
  }

  /**
   * @param {string} id Tracking ID.
   * @return {!DeliveryRequest} The request.
   * @throws {ValidationError} When no request has this ID.
   */
  findRequest(id) {
    const request = this.requests.find((item) => item.id === id);
    if (!request) {
      throw new ValidationError(`No delivery request found with ID ${id}.`);
    }
    return request;
  }

  /** @param {!DeliveryRequest} request New request (shown first in lists). */
  addRequest(request) {
    this.requests.unshift(request);
  }

  /** @param {string} id Tracking ID of the request to delete. */
  removeRequest(id) {
    this.requests = this.requests.filter((item) => item.id !== id);
  }
}
