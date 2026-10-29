'use strict';

/**
 * @fileoverview Central input validation rules. Every form in the system
 * uses these checks so that the same rule is never written twice.
 */

/** Static helper class holding all field-level validation rules. */
class Validator {
  /**
   * Checks that a person's name is present and sensible.
   * @param {string} value Raw input.
   * @param {string} label Field name used in the error message.
   * @return {string} Trimmed name.
   * @throws {ValidationError} When the name is invalid.
   */
  static name(value, label) {
    const name = String(value ?? '').trim();
    if (name.length < 2) {
      throw new ValidationError(`${label} must contain at least 2 characters.`);
    }
    if (!/^\p{L}[\p{L} .'-]*$/u.test(name)) {
      throw new ValidationError(
        `${label} can only contain letters, spaces, apostrophes and hyphens.`,
      );
    }
    return name;
  }

  /**
   * Checks an Australian-style phone number (8 to 12 digits).
   * Spaces, brackets, hyphens and a leading + are allowed for readability.
   * @param {string} value Raw input.
   * @return {string} Trimmed phone number.
   * @throws {ValidationError} When the phone number is invalid.
   */
  static phone(value) {
    const phone = String(value ?? '').trim();
    const digits = phone.replace(/\D/g, '');
    if (!/^\+?[\d\s()-]+$/.test(phone) || digits.length < 8 || digits.length > 12) {
      throw new ValidationError(
        'Enter a valid phone number with 8 to 12 digits, e.g. 0412 345 678.',
      );
    }
    return phone;
  }

  /**
   * Checks an optional email address.
   * @param {string} value Raw input (may be empty).
   * @return {string} Trimmed email, or an empty string.
   * @throws {ValidationError} When a non-empty email is invalid.
   */
  static optionalEmail(value) {
    const email = String(value ?? '').trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new ValidationError(
        'Enter a valid email address, e.g. name@example.com, or leave it blank.',
      );
    }
    return email;
  }

  /**
   * Checks that pickup and delivery addresses are complete and different.
   * The comparison ignores letter case and repeated spaces.
   * @param {string} pickup Raw pickup address.
   * @param {string} delivery Raw delivery address.
   * @return {{pickupAddress: string, deliveryAddress: string}} Trimmed values.
   * @throws {ValidationError} When either address is invalid.
   */
  static addresses(pickup, delivery) {
    const pickupAddress = String(pickup ?? '').trim();
    const deliveryAddress = String(delivery ?? '').trim();
    if (pickupAddress.length < 5) {
      throw new ValidationError(
        'Enter a complete pickup address (at least 5 characters).',
      );
    }
    if (deliveryAddress.length < 5) {
      throw new ValidationError(
        'Enter a complete delivery address (at least 5 characters).',
      );
    }
    const normalise = (text) => text.toLowerCase().replace(/\s+/g, ' ');
    if (normalise(pickupAddress) === normalise(deliveryAddress)) {
      throw new ValidationError('Pickup and delivery addresses must be different.');
    }
    return { pickupAddress, deliveryAddress };
  }

  /**
   * Checks the parcel description and number of parcels.
   * @param {string} description Raw description.
   * @param {string|number} count Raw parcel count.
   * @return {{description: string, count: number}} Clean values.
   * @throws {ValidationError} When either value is invalid.
   */
  static parcel(description, count) {
    const text = String(description ?? '').trim();
    if (text.length < 3) {
      throw new ValidationError('Describe the parcel (at least 3 characters).');
    }
    const number = Number(count);
    if (String(count).trim() === '' || !Number.isInteger(number) ||
        number < 1 || number > 50) {
      throw new ValidationError(
        'Number of parcels must be a whole number from 1 to 50.',
      );
    }
    return { description: text, count: number };
  }

  /**
   * Checks a quoted amount in dollars.
   * @param {string|number} value Raw amount.
   * @return {number} Amount rounded to cents.
   * @throws {ValidationError} When the amount is invalid.
   */
  static amount(value) {
    const amount = Number(value);
    if (String(value ?? '').trim() === '' || !Number.isFinite(amount) ||
        amount <= 0 || amount > 10000) {
      throw new ValidationError(
        'Enter a delivery cost greater than $0 and no more than $10,000.',
      );
    }
    return Math.round(amount * 100) / 100;
  }

  /**
   * Checks estimated pickup and delivery dates for a quote.
   * Pickup cannot be in the past and delivery cannot be before pickup.
   * @param {string} pickup Pickup date (YYYY-MM-DD).
   * @param {string} delivery Delivery date (YYYY-MM-DD).
   * @return {{pickupEstimate: string, deliveryEstimate: string}} Dates.
   * @throws {ValidationError} When the dates are invalid.
   */
  static quoteDates(pickup, delivery) {
    const isDate = (text) => /^\d{4}-\d{2}-\d{2}$/.test(String(text ?? ''));
    if (!isDate(pickup) || !isDate(delivery)) {
      throw new ValidationError(
        'Choose both an estimated pickup date and delivery date.',
      );
    }
    if (pickup < dateISO(0)) {
      throw new ValidationError('Estimated pickup date cannot be in the past.');
    }
    if (delivery < pickup) {
      throw new ValidationError(
        'Estimated delivery date must be on or after the pickup date.',
      );
    }
    return { pickupEstimate: pickup, deliveryEstimate: delivery };
  }

  /**
   * Checks a free-text reason, such as why a delivery failed.
   * @param {string} value Raw input.
   * @return {string} Trimmed reason.
   * @throws {ValidationError} When the reason is too short.
   */
  static reason(value) {
    const reason = String(value ?? '').trim();
    if (reason.length < 5) {
      throw new ValidationError('Give a reason of at least 5 characters.');
    }
    return reason;
  }
}
