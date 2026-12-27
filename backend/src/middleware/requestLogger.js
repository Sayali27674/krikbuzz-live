/**
 * Request Logger Middleware
 * Logs all incoming HTTP requests with performance metrics
 * Sets request ID for distributed tracing
 */

import { randomUUID } from 'crypto';
import logger from '../utils/logger.js';

export const requestLogger = (req, res, next) => {
  // Set request ID from header or generate new one
  const requestId = req.headers['x-request-id'] || randomUUID().split('-')[0];
  logger.setRequestId(requestId);
  
  // Store request ID in response headers for client tracking
  res.setHeader('X-Request-ID', requestId);

  // Record request start time for performance measurement
  const startTime = Date.now();

  // Track whether we've already logged this response
  let logged = false;

  // Capture original res.json and res.send to measure response time
  const originalJson = res.json.bind(res);
  const originalSend = res.send.bind(res);

  res.json = function(data) {
    if (!logged) {
      logged = true;
      const durationMs = Date.now() - startTime;
      logger.info(`${req.method} ${req.path}`, {
        method: req.method,
        path: req.path,
        statusCode: res.statusCode,
        durationMs,
        requestId,
      });
    }
    return originalJson(data);
  };

  res.send = function(data) {
    if (!logged) {
      logged = true;
      const durationMs = Date.now() - startTime;
      logger.info(`${req.method} ${req.path}`, {
        method: req.method,
        path: req.path,
        statusCode: res.statusCode,
        durationMs,
        requestId,
      });
    }
    return originalSend(data);
  };

  next();
};
