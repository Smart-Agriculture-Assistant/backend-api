// Every error the API sends has a stable `code` (the app checks it) and a localized `message`
// (safe to show to the user). The message is built in the error handler from `code`, in the
// language of the request, so services never write user-facing text.
export class AppError extends Error {
  constructor(statusCode, code, { details = [], params = {}, headers = {} } = {}) {
    super(code);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details; // [{ field, code }]; the handler adds a localized `message` to each
    this.params = params; // values for {placeholders} in the message
    this.headers = headers;
  }

  static validation(details) {
    return new AppError(422, 'validation_failed', { details });
  }
}
