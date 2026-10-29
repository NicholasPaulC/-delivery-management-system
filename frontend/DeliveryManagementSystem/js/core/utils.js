'use strict';

/**
 * @fileoverview Shared constants and small helper functions used by every
 * layer of the Delivery Management System.
 */

/** Lifecycle states of a DeliveryRequest, in workflow order. */
const STATUS = Object.freeze([
  'requested',
  'quoted',
  'accepted',
  'declined',
  'assigned',
  'picked_up',
  'delivered',
  'failed',
]);

/** Human-readable labels for each lifecycle state. */
const STATUS_NAME = Object.freeze({
  requested: 'Requested',
  quoted: 'Quoted',
  accepted: 'Accepted',
  declined: 'Declined',
  assigned: 'Assigned',
  picked_up: 'Picked up',
  delivered: 'Delivered',
  failed: 'Failed',
});

/** Statuses in which a delivery is finished and can no longer change. */
const CLOSED_STATUSES = Object.freeze(['declined', 'delivered', 'failed']);

/** Statuses in which a delivery staff member is busy with a job. */
const BUSY_STATUSES = Object.freeze(['assigned', 'picked_up']);

/** Accepted payment methods (no real payment is processed). */
const PAYMENT_METHODS = Object.freeze({ cash: 'Cash', card: 'Card' });

/**
 * Returns the first element matching a CSS selector.
 * Typed as `any` so callers can use input, select and form properties
 * without a cast on every line.
 * @param {string} selector CSS selector.
 * @return {*} The matching element, or null.
 */
const $ = (selector) => document.querySelector(selector);

/**
 * Escapes text so it can be safely inserted into HTML.
 * @param {*} value Any value.
 * @return {string} HTML-safe text.
 */
const esc = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (ch) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        ch
      ],
  );

/**
 * Returns a local calendar date as YYYY-MM-DD, offset by a number of days.
 * @param {number=} offset Days from today (negative for the past).
 * @return {string} Date in ISO (YYYY-MM-DD) format.
 */
const dateISO = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
};

/**
 * Formats an ISO date (or date-time) for display, e.g. "29 Oct 2026".
 * @param {?string} iso ISO date string.
 * @return {string} Formatted date, or a dash when empty.
 */
const displayDate = (iso) =>
  iso
    ? new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString('en-AU', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '—';

/**
 * Formats a number as Australian dollars.
 * @param {number|string} n Amount.
 * @return {string} Formatted currency.
 */
const money = (n) =>
  new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency: 'AUD',
    maximumFractionDigits: 2,
  }).format(Number(n) || 0);

/**
 * Generates a short random identifier such as "DEL-4K2QZ".
 * @param {string} prefix Identifier prefix.
 * @return {string} New identifier.
 */
const shortId = (prefix) =>
  `${prefix}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

/**
 * Returns up to two upper-case initials for a name.
 * @param {string} name Full name.
 * @return {string} Initials.
 */
const initials = (name) =>
  String(name)
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

/**
 * Error raised when user input or a requested action breaks a business rule.
 * Its message is always written for the end user (design heuristic H5).
 */
class ValidationError extends Error {
  /** @param {string} message Plain-language explanation for the user. */
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}
