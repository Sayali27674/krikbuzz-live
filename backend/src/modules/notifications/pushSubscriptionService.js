/**
 * Push Subscription Service
 * Manages browser push subscriptions
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

class PushSubscriptionService {
  /**
   * Register push subscription
   */
  async registerSubscription(userId, subscriptionData) {
    try {
      // Check if subscription already exists
      const existing = await prisma.pushSubscription.findUnique({
        where: { endpoint: subscriptionData.endpoint },
      });

      if (existing && existing.userId === userId) {
        // Already subscribed
        return existing;
      }

      if (existing && existing.userId !== userId) {
        // Update to new user
        await prisma.pushSubscription.update({
          where: { endpoint: subscriptionData.endpoint },
          data: { userId },
        });
      } else {
        // Create new subscription
        await prisma.pushSubscription.create({
          data: {
            userId,
            endpoint: subscriptionData.endpoint,
            p256dh: subscriptionData.keys.p256dh,
            auth: subscriptionData.keys.auth,
          },
        });
      }

      return { success: true };
    } catch (error) {
      console.error('Error registering subscription:', error);
      throw error;
    }
  }

  /**
   * Unsubscribe
   */
  async unsubscribe(userId, endpoint) {
    try {
      await prisma.pushSubscription.deleteMany({
        where: {
          userId,
          endpoint,
        },
      });
      return { success: true };
    } catch (error) {
      console.error('Error unsubscribing:', error);
      throw error;
    }
  }

  /**
   * Get user subscriptions
   */
  async getUserSubscriptions(userId) {
    try {
      const subscriptions = await prisma.pushSubscription.findMany({
        where: { userId },
      });
      return subscriptions;
    } catch (error) {
      console.error('Error getting user subscriptions:', error);
      return [];
    }
  }

  /**
   * Get all subscriptions (for bulk sending)
   */
  async getAllSubscriptions(userIds = null) {
    try {
      const where = userIds ? { userId: { in: userIds } } : {};
      const subscriptions = await prisma.pushSubscription.findMany({
        where,
        select: {
          endpoint: true,
          p256dh: true,
          auth: true,
        },
      });

      // Convert to web-push format
      return subscriptions.map(sub => ({
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.p256dh,
          auth: sub.auth,
        },
      }));
    } catch (error) {
      console.error('Error getting all subscriptions:', error);
      return [];
    }
  }

  /**
   * Remove expired subscription
   */
  async removeExpiredSubscription(endpoint) {
    try {
      await prisma.pushSubscription.deleteMany({
        where: { endpoint },
      });
    } catch (error) {
      console.error('Error removing expired subscription:', error);
    }
  }

  /**
   * Check if user has subscriptions
   */
  async hasSubscriptions(userId) {
    try {
      const count = await prisma.pushSubscription.count({
        where: { userId },
      });
      return count > 0;
    } catch (error) {
      console.error('Error checking subscriptions:', error);
      return false;
    }
  }
}

export const pushSubscriptionService = new PushSubscriptionService();
