class ApiError extends Error {
  /**
   * @param {number} statusCode
   * @param {string} message
   * @param {Array|Object|null} details
   */
  constructor(statusCode, message, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
