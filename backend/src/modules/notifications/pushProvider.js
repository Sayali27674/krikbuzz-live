/**
 * Push Provider
 * Web Push notification service using web-push library
 */

import webpush from 'web-push';
import env from '../../config/env.js';

class PushProvider {
  constructor() {
    this.isConfigured = !!env.VAPID_PUBLIC_KEY && !!env.VAPID_PRIVATE_KEY;

    if (this.isConfigured) {
      webpush.setVapidDetails(
        env.VAPID_SUBJECT,
        env.VAPID_PUBLIC_KEY,
        env.VAPID_PRIVATE_KEY
      );
    }
  }

  /**
   * Get public VAPID key
   */
  getPublicKey() {
    return env.VAPID_PUBLIC_KEY;
  }

  /**
   * Check if push is configured
   */
  isReady() {
    return this.isConfigured;
  }

  /**
   * Send push notification
   */
  async sendNotification(subscription, payload) {
    if (!this.isConfigured) {
      throw new Error('Push notifications not configured');
    }

    try {
      await webpush.sendNotification(subscription, JSON.stringify(payload));
      return { success: true };
    } catch (error) {
      if (error.statusCode === 410) {
        // Subscription expired/invalid
        return { success: false, expired: true, error: 'Subscription expired' };
      }
      throw error;
    }
  }

  /**
   * Send bulk notifications
   */
  async sendBulkNotifications(subscriptions, payload) {
    if (!this.isConfigured) {
      throw new Error('Push notifications not configured');
    }

    const results = {
      sent: 0,
      failed: 0,
      expired: [],
    };

    for (const subscription of subscriptions) {
      try {
        await webpush.sendNotification(subscription, JSON.stringify(payload));
        results.sent++;
      } catch (error) {
        if (error.statusCode === 410) {
          results.expired.push(subscription);
        }
        results.failed++;
      }
    }

    return results;
  }
}

export const pushProvider = new PushProvider();
