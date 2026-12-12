import { env } from '../../config/env.js';

// Every error leaves the API in the same shape: { error: { message, details? } }
export function errorHandler(err, _req, res, _next) {
  let status = err.statusCode ?? 500;
  let message = err.message;

  if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON body';
  } else if (err.code === 11000) {
    status = 409;
    message = 'Resource already exists';
  }

  const unexpected = status >= 500 && status !== 501;
  if (unexpected) {
    console.error(err);
    if (env.isProduction) message = 'Internal server error';
  }

  res.status(status).json({
    error: { message, ...(err.details && { details: err.details }) },
  });
}
