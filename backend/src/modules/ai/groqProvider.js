/**
 * Groq Provider
 * Abstraction for Groq API calls with timeout and error handling
 */

import env from '../../config/env.js';

class GroqProvider {
  constructor() {
    this.isConfigured = !!env.GROQ_API_KEY;
    this.timeout = env.GROQ_TIMEOUT_MS;
    this.apiEndpoint = 'https://api.groq.com/openai/v1/chat/completions';
  }

  /**
   * Call Groq API with structured messages
   * @param {string} model - Model name
   * @param {Array} messages - Chat messages
   * @param {Object} options - Additional options
   * @returns {Promise<string>} - Response content
   */
  async call(model, messages, options = {}) {
    if (!this.isConfigured) {
      throw new Error('Groq API key not configured');
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(this.apiEndpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${env.GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: options.temperature || 0.7,
          max_tokens: options.maxTokens || 500,
          top_p: options.topP || 0.9,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        if (response.status === 429) {
          throw new Error('RATE_LIMITED');
        }
        throw new Error(`Groq API error: ${response.status}`);
      }

      const data = await response.json();

      if (!data.choices || !data.choices[0]?.message?.content) {
        throw new Error('Invalid Groq response format');
      }

      return data.choices[0].message.content;
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('TIMEOUT');
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Check if Groq is configured
   */
  isReady() {
    return this.isConfigured;
  }
}

export const groqProvider = new GroqProvider();
