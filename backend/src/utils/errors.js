// Custom error class
export class AppError extends Error {
  constructor(message, statusCode, errorCode = 'INTERNAL_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

// Common error responses
export const errors = {
  UNAUTHORIZED: new AppError('Unauthorized', 401, 'UNAUTHORIZED'),
  FORBIDDEN: new AppError('Forbidden', 403, 'FORBIDDEN'),
  NOT_FOUND: new AppError('Not found', 404, 'NOT_FOUND'),
  INVALID_INPUT: new AppError('Invalid input', 400, 'INVALID_INPUT'),
  CONFLICT: new AppError('Resource already exists', 409, 'CONFLICT'),
  INTERNAL_ERROR: new AppError('Internal server error', 500, 'INTERNAL_ERROR'),
};

// Error response formatter
export const formatErrorResponse = (error) => {
  if (error instanceof AppError) {
    return {
      success: false,
      message: error.message,
      error: error.errorCode,
      statusCode: error.statusCode,
    };
  }

  // Handle Zod validation errors
  if (error.issues) {
    return {
      success: false,
      message: 'Validation error',
      error: 'VALIDATION_ERROR',
      statusCode: 400,
      details: error.issues,
    };
  }

  return {
    success: false,
    message: 'Internal server error',
    error: 'INTERNAL_ERROR',
    statusCode: 500,
  };
};
