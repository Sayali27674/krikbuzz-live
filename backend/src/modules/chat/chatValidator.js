/**
 * Chat Message Validator
 * Validates and sanitizes chat message input
 */

import { z } from 'zod';
import env from '../../config/env.js';

export const chatMessageSchema = z.object({
  text: z
    .string()
    .min(1, 'Message cannot be empty')
    .refine(
      (text) => text.trim().length > 0,
      'Message must contain non-whitespace content'
    ),
});

/**
 * Validate and sanitize chat message
 */
export function validateChatMessage(data) {
  try {
    const validated = chatMessageSchema.parse(data);
    
    // First, truncate to max length (before sanitization)
    let text = validated.text;
    if (text.length > env.CHAT_MAX_MESSAGE_LENGTH) {
      text = text.substring(0, env.CHAT_MAX_MESSAGE_LENGTH);
    }
    
    // Sanitize: normalize whitespace
    const sanitized = {
      text: text
        .trim()
        .replace(/\s+/g, ' ') // Normalize multiple spaces
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '') // Remove control characters
    };

    return { valid: true, data: sanitized, error: null };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        valid: false,
        data: null,
        error: error.errors[0]?.message || 'Invalid message'
      };
    }
    return {
      valid: false,
      data: null,
      error: 'Validation error'
    };
  }
}

/**
 * Escape HTML special characters
 */
export function escapeHtml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, (char) => map[char]);
}
