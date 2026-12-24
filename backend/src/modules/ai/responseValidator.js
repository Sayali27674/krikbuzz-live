/**
 * AI Response Validator
 * Validates and sanitizes AI-generated responses
 */

class ResponseValidator {
  /**
   * Validate commentary response
   * @param {string} response - AI-generated commentary
   * @returns {boolean} - Whether response is valid
   */
  validateCommentary(response) {
    if (!response || typeof response !== 'string') {
      return false;
    }

    // Check length (reasonable cricket commentary)
    if (response.length < 10 || response.length > 1000) {
      return false;
    }

    // Check for obviously fake content
    const suspiciousPatterns = [
      /I don't have access to/i,
      /I cannot access/i,
      /I don't know/i,
      /unable to determine/i,
      /I cannot provide/i,
    ];

    for (const pattern of suspiciousPatterns) {
      if (pattern.test(response)) {
        return false;
      }
    }

    return true;
  }

  /**
   * Validate Ask the Match response
   * @param {string} response - AI-generated answer
   * @returns {boolean} - Whether response is valid
   */
  validateAnswer(response) {
    if (!response || typeof response !== 'string') {
      return false;
    }

    // Check length
    if (response.length < 10 || response.length > 2000) {
      return false;
    }

    return true;
  }

  /**
   * Validate summary response
   * @param {string} response - AI-generated summary
   * @returns {boolean} - Whether response is valid
   */
  validateSummary(response) {
    if (!response || typeof response !== 'string') {
      return false;
    }

    // Check length
    if (response.length < 50 || response.length > 2000) {
      return false;
    }

    return true;
  }

  /**
   * Sanitize response (remove harmful content)
   * @param {string} response - Response to sanitize
   * @returns {string} - Sanitized response
   */
  sanitize(response) {
    if (!response) return '';

    return response
      .trim()
      .replace(/```[\s\S]*?```/g, '') // Remove code blocks
      .replace(/^#+\s+/gm, '') // Remove markdown headers
      .replace(/<script>|<\/script>|<iframe>|<\/iframe>|javascript:/gi, '') // Remove dangerous tags
      .substring(0, 2000); // Enforce max length
  }
}

export const responseValidator = new ResponseValidator();
