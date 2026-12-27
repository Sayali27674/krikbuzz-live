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
      
      // On certain errors (timeout, rate limit, service unavailable), return provider error
      // This tells the caller the service is unavailable, not that the message is bad
      if (error.message.includes('timed out') || 
          error.message.includes('429') || 
          error.message.includes('500') ||
          error.message.includes('unavailable')) {
        return {
          approved: false,
          category: 'provider_error',
          reason: 'Moderation service temporarily unavailable'
        };
      }
      
      // For other errors (like API request issues), fall back to keyword moderation
      // Don't block legitimate messages when the provider is misconfigured
      console.warn('Groq API error, falling back to keyword moderation');
      return this.fallbackModeration(text);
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
              content: `You are a cricket fan chat moderator. Analyze messages strictly. Respond with ONLY a JSON object (no other text):
{
  "approved": boolean,
  "category": "safe|harassment|hate_speech|threats|spam|other",
  "reason": "string or null"
}

LENIENT with: cricket discussions, excitement, jokes, friendly banter, sports criticism.
BLOCK ONLY: targeted harassment, hate speech, threats, severe abuse, spam.`
            },
            {
              role: 'user',
              content: text
            }
          ],
          temperature: 0.1,
          max_tokens: 50,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Groq API HTTP ${response.status}:`, errorText.substring(0, 100));
        
        // Categorize the error
        if (response.status === 400) {
          throw new Error(`Groq API request invalid: ${response.status}`);
        } else if (response.status === 404) {
          throw new Error(`Groq model not found or not accessible: ${response.status}`);
        } else if (response.status === 429) {
          throw new Error(`Groq API rate limited: ${response.status}`);
        } else if (response.status >= 500) {
          throw new Error(`Groq API unavailable: ${response.status}`);
        } else {
          throw new Error(`Groq API error: ${response.status}`);
        }
      }

      const data = await response.json();
      
      if (!data.choices || !data.choices[0]?.message?.content) {
        throw new Error('Invalid Groq response format');
      }

      // Parse the JSON response - it should be a valid JSON object
      const content = data.choices[0].message.content.trim();
      
      // Extract JSON from response (handle cases where model adds extra text)
      let parsed;
      try {
        parsed = JSON.parse(content);
      } catch (e) {
        // Try to extract JSON from the response
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsed = JSON.parse(jsonMatch[0]);
        } else {
          throw new Error('Could not parse moderation response as JSON');
        }
      }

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
