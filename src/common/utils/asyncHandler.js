// Express 5 already forwards rejected promises to the error handler. This wrapper stays so
// the same code also works if the project is ever run on Express 4.
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
