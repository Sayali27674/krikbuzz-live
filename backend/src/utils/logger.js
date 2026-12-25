/**
 * Structured Logger Utility
 * Provides consistent, JSON-formatted logging for production debugging
 * Includes request ID correlation for tracing
 */

import { randomUUID } from 'crypto';

class Logger {
  constructor() {
    this.requestId = null;
  }

  /**
   * Set request ID for correlation
   */
  setRequestId(id) {
    this.requestId = id;
  }

  /**
   * Get current request ID or generate new one
   */
  getRequestId() {
    if (!this.requestId) {
      this.requestId = randomUUID().split('-')[0]; // Short ID for readability
    }
    return this.requestId;
  }

  /**
   * Format log message as JSON
   */
  formatLog(level, message, data = {}) {
    return JSON.stringify({
      timestamp: new Date().toISOString(),
      level,
      requestId: this.getRequestId(),
      message,
      ...data,
    });
  }

  /**
   * Log info level
   */
  info(message, data = {}) {
    console.log(this.formatLog('INFO', message, data));
  }

  /**
   * Log warning level
   */
  warn(message, data = {}) {
    console.warn(this.formatLog('WARN', message, data));
  }

  /**
   * Log error level
   */
  error(message, error = null, data = {}) {
    const errorData = error ? {
      error: error.message,
      stack: error.stack,
      ...data,
    } : data;
    console.error(this.formatLog('ERROR', message, errorData));
  }

  /**
   * Log debug level (development only)
   */
  debug(message, data = {}) {
    if (process.env.NODE_ENV === 'development') {
      console.log(this.formatLog('DEBUG', message, data));
    }
  }

  /**
   * Log metrics
   */
  metrics(name, value, unit = '', tags = {}) {
    this.info(`METRIC: ${name}`, {
      metric: name,
      value,
      unit,
      tags,
    });
  }

  /**
   * Log performance timing
   */
  timing(label, durationMs) {
    this.info(`TIMING: ${label}`, {
      label,
      durationMs,
      requestId: this.getRequestId(),
    });
  }
}

// Create singleton instance
const logger = new Logger();

export default logger;
