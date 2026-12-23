/**
 * Chat Moderation Provider
 * Abstraction for AI-powered content moderation
 */

import env from '../../config/env.js';

class ModerationProvider {
  constructor() {
    this.isConfigured = !!env.GROQ_API_KEY;
    this.timeout = env.CHAT_MODERATION_TIMEOUT_MS;
  }

  /**
   * Check if message is safe using AI moderation
   * @param {string} text - Message text
   * @returns {Promise<{approved: boolean, category: string, reason: string}>}
   */
  async checkMessage(text) {
    // If not configured, use fallback policy
    if (!this.isConfigured) {
      return this.fallbackModeration(text);
    }

    try {
      const result = await this.callGroqModeration(text);
      return result;
    } catch (error) {
      console.error('Moderation provider error:', error.message);
      // On error, do NOT silently approve - return failure
      return {
        approved: false,
        category: 'provider_error',
        reason: 'Moderation service temporarily unavailable'
      };
    }
  }

  /**
   * Call Groq API for moderation
   */
  async callGroqModeration(text) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${env.GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: env.GROQ_MODERATION_MODEL,
          messages: [
            {
              role: 'system',
              content: `You are a cricket fan chat moderator. Analyze the following message and respond with a JSON object containing:
- approved: boolean (true if safe, false if violates guidelines)
- category: string (safe, harassment, hate_speech, threats, spam, or other)
- reason: string (brief reason if rejected, null if approved)

Guidelines:
- Allow normal cricket discussions, friendly banter, excitement about cricket
- Allow sports criticism and respectful disagreement
- Block hate speech, targeted harassment, threats, violence encouragement
- Block sexual harassment, abusive insults, discriminatory language
- Block spam and disruptive repeated messages
- Be lenient with casual conversation and sports excitement

Respond ONLY with valid JSON, no other text.`
            },
            {
              role: 'user',
              content: `Analyze this message: "${text}"`
            }
          ],
          temperature: 0.3,
          max_tokens: 100,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Groq API error: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.choices || !data.choices[0]?.message?.content) {
        throw new Error('Invalid Groq response format');
      }

      // Parse the JSON response
      const content = data.choices[0].message.content;
      const parsed = JSON.parse(content);

      // Validate response format
      if (typeof parsed.approved !== 'boolean' || typeof parsed.category !== 'string') {
        throw new Error('Invalid moderation response structure');
      }

      return {
        approved: parsed.approved,
        category: parsed.category,
        reason: parsed.reason || null
      };
    } catch (error) {
      if (error.name === 'AbortError') {
        console.error('Moderation request timeout');
        throw new Error('Moderation check timed out');
      }
      throw error;
    }
  }

  /**
   * Fallback moderation when provider not configured
   * Uses simple keyword-based detection
   */
  fallbackModeration(text) {
    const lowerText = text.toLowerCase();

    // Spam keywords - common spam patterns
    const spamKeywords = [
      'click here', 'buy now', 'visit us', 'sign up', 'free money', 'casino',
      'lottery', 'win now', 'download', 'limited time', 'act now', 'hurry',
      'viagra', 'cialis', 'pharmacy', 'cheap', 'discount code'
    ];

    const isSpam = spamKeywords.some(keyword => 
      lowerText.includes(keyword)
    );

    if (isSpam) {
      return {
        approved: false,
        category: 'spam',
        reason: 'Message contains spam patterns'
      };
    }

    // Abusive keywords - hate speech, harassment
    const abusiveKeywords = [
      'hate', 'kill', 'die', 'stupid', 'idiot', 'racist', 'sexist',
      'harassment', 'threat', 'violence', 'abuse'
    ];

    const isAbusive = abusiveKeywords.some(keyword => 
      lowerText.includes(keyword)
    );

    if (isAbusive) {
      return {
        approved: false,
        category: 'harassment',
        reason: 'Message contains potentially abusive content'
      };
    }

    return {
      approved: true,
      category: 'safe',
      reason: null
    };
  }
}

export const moderationProvider = new ModerationProvider();
