import { verifyToken } from '../utils/jwt.js';
import { AppError } from '../utils/errors.js';

export const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Missing or invalid authorization header', 401, 'UNAUTHORIZED'));
  }

  const token = authHeader.slice(7); // Remove 'Bearer ' prefix

  const payload = verifyToken(token);
  if (!payload) {
    return next(new AppError('Invalid or expired token', 401, 'UNAUTHORIZED'));
  }

  req.user = payload;
  next();
};

export const adminMiddleware = (req, res, next) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    return next(new AppError('Admin access required', 403, 'FORBIDDEN'));
  }
  next();
};
