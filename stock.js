// Business logic for stock calculation.
// Kept separate from server.js so it can be tested without starting a server.

// Thrown when the client sends invalid data. server.js turns it into HTTP 400.
class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

// Checks that one value is present and is a non-negative integer.
function validateField(name, value) {
  if (value === undefined) {
    throw new ValidationError(`${name} is required`);
  }

  // Number.isInteger() is false for decimals, strings, null, booleans and arrays.
  if (!Number.isInteger(value) || value < 0) {
    throw new ValidationError(`${name} must be a non-negative integer`);
  }
}

// Returns the remaining stock, or throws a ValidationError for invalid input.
function calculateRemaining(quantity, sold) {
  validateField('quantity', quantity);
  validateField('sold', sold);

  if (sold > quantity) {
    throw new ValidationError('sold cannot exceed quantity');
  }

  return quantity - sold;
}

module.exports = { calculateRemaining, ValidationError };
