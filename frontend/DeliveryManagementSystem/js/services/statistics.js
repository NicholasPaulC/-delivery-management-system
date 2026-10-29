'use strict';

/**
 * @fileoverview DeliveryStatistics summarises finished deliveries for a
 * reporting period, for the whole business or one delivery staff member.
 */

/** Reporting periods offered to the user (matches Assignment 1, task 2.8). */
const PERIODS = Object.freeze({
  daily: 'Today',
  weekly: 'Last 7 days',
  monthly: 'Last 30 days',
  yearly: 'Last 12 months',
  ytd: 'Year to date',
  all: 'All time',
});

/** Produces delivery statistics from the stored requests. */
class DeliveryStatistics {
  /** @param {!DataStore} store Repository of requests and staff. */
  constructor(store) {
    this.store = store;
  }

  /**
   * Returns the first date (YYYY-MM-DD) included in a period.
   * @param {string} period Key of PERIODS.
   * @return {string} Start date; "" means no lower limit.
   */
  static periodStart(period) {
    switch (period) {
      case 'daily':
        return dateISO(0);
      case 'weekly':
        return dateISO(-6);
      case 'monthly':
        return dateISO(-29);
      case 'yearly':
        return dateISO(-364);
      case 'ytd':
        return `${new Date().getFullYear()}-01-01`;
      case 'all':
        return '';
      default:
        throw new ValidationError('Choose a valid reporting period.');
    }
  }

  /**
   * Returns the date a request was completed or failed, if any.
   * @param {!DeliveryRequest} request Request to inspect.
   * @return {?string} ISO date-time, or null while still open.
   */
  static finishedAt(request) {
    return request.deliveredAt || request.failedAt || null;
  }

  /**
   * Builds the statistics summary for a period and (optionally) one staff.
   * @param {string} period Key of PERIODS.
   * @param {string=} staffId Staff ID, or "all" for the whole business.
   * @return {{period: string, delivered: number, failed: number,
   *     successRate: number, revenue: number, averageValue: number,
   *     byStaff: !Array<{staff: !DeliveryStaff, delivered: number,
   *     failed: number, revenue: number}>}} Summary figures.
   */
  summary(period, staffId = 'all') {
    if (staffId !== 'all' && !this.store.findStaff(staffId)) {
      throw new ValidationError('Choose a valid delivery staff member.');
    }
    const start = DeliveryStatistics.periodStart(period);
    const finished = this.store.requests.filter((request) => {
      const date = DeliveryStatistics.finishedAt(request);
      return date && date.slice(0, 10) >= start &&
        (staffId === 'all' || request.staffId === staffId);
    });
    const totals = DeliveryStatistics.totals(finished);
    const staffList = staffId === 'all' ?
      this.store.staff :
      [this.store.findStaff(staffId)];
    const byStaff = staffList
      .map((staff) => ({
        staff,
        ...DeliveryStatistics.totals(
          finished.filter((request) => request.staffId === staff.id),
        ),
      }))
      .filter((row) => staffId !== 'all' || row.staff.active ||
        row.delivered + row.failed > 0);
    return { period: PERIODS[period], ...totals, byStaff };
  }

  /**
   * Counts deliveries and adds up the payments of a list of requests.
   * @param {!Array<!DeliveryRequest>} requests Finished requests.
   * @return {{delivered: number, failed: number, successRate: number,
   *     revenue: number, averageValue: number}} Totals.
   */
  static totals(requests) {
    const delivered = requests.filter((r) => r.status === 'delivered').length;
    const failed = requests.filter((r) => r.status === 'failed').length;
    const revenue = requests.reduce(
      (sum, r) => sum + (r.payment ? Number(r.payment.amount) : 0),
      0,
    );
    const paid = requests.filter((r) => r.payment).length;
    return {
      delivered,
      failed,
      successRate: delivered + failed ?
        Math.round((delivered / (delivered + failed)) * 100) :
        0,
      revenue,
      averageValue: paid ? revenue / paid : 0,
    };
  }
}
