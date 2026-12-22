import { formatErrorResponse } from '../utils/errors.js';

export const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  const errorResponse = formatErrorResponse(err);
  const statusCode = errorResponse.statusCode || 500;

  res.status(statusCode).json(errorResponse);
};
