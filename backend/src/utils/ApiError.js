/** Error carrying an HTTP status code, handled by the error middleware. */
class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

module.exports = ApiError;
