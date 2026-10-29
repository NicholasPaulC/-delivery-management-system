'use strict';

/**
 * @fileoverview DeliveryScheduler decides which delivery staff can be
 * allocated to an accepted request.
 */

/** Matches accepted requests with available delivery staff. */
class DeliveryScheduler {
  /** @param {!DataStore} store Repository of staff and requests. */
  constructor(store) {
    this.store = store;
  }

  /**
   * Returns true when the staff member has an unfinished job.
   * @param {!DeliveryStaff} staff Staff member to check.
   * @return {boolean} True when busy.
   */
  isBusy(staff) {
    return this.store.requests.some(
      (job) => job.staffId === staff.id && BUSY_STATUSES.includes(job.status),
    );
  }

  /**
   * Lists staff who are employed, marked available and not on another job.
   * @return {!Array<!DeliveryStaff>} Staff who can be assigned.
   */
  availableStaff() {
    return this.store.staff.filter(
      (staff) =>
        staff.active &&
        staff.availability.canTakeDelivery() &&
        !this.isBusy(staff),
    );
  }

  /**
   * Assigns an available staff member to an accepted request.
   * @param {!DeliveryRequest} request Request with an accepted quote.
   * @param {string} staffId ID of the chosen staff member.
   * @return {!DeliveryStaff} The assigned staff member.
   * @throws {ValidationError} When the request or staff member is not ready.
   */
  assign(request, staffId) {
    if (!staffId) {
      throw new ValidationError('Select a delivery staff member.');
    }
    const staff = this.availableStaff().find((item) => item.id === staffId);
    if (!staff) {
      throw new ValidationError(
        'This staff member is not available. Select another available staff member.',
      );
    }
    request.assignStaff(staff);
    return staff;
  }
}
