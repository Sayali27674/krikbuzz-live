/**
 * Notification Preferences Service
 * Manages user notification preferences
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

class NotificationPreferencesService {
  /**
   * Get user preferences
   */
  async getPreferences(userId) {
    try {
      let prefs = await prisma.notificationPreferences.findUnique({
        where: { userId },
      });

      // Create default preferences if not exist
      if (!prefs) {
        prefs = await prisma.notificationPreferences.create({
          data: {
            userId,
            wickets: true,
            matchStart: true,
            matchComplete: true,
            importantEvents: false,
          },
        });
      }

      return prefs;
    } catch (error) {
      console.error('Error getting preferences:', error);
      throw error;
    }
  }

  /**
   * Update preferences
   */
  async updatePreferences(userId, updates) {
    try {
      const prefs = await prisma.notificationPreferences.upsert({
        where: { userId },
        create: {
          userId,
          ...updates,
        },
        update: updates,
      });

      return prefs;
    } catch (error) {
      console.error('Error updating preferences:', error);
      throw error;
    }
  }

  /**
   * Check if user wants notifications for event type
   */
  async wantsNotification(userId, eventType) {
    try {
      const prefs = await this.getPreferences(userId);

      switch (eventType) {
        case 'WICKET':
          return prefs.wickets;
        case 'MATCH_START':
          return prefs.matchStart;
        case 'MATCH_COMPLETE':
          return prefs.matchComplete;
        case 'IMPORTANT_EVENT':
          return prefs.importantEvents;
        default:
          return false;
      }
    } catch (error) {
      console.error('Error checking notification preference:', error);
      return false;
    }
  }
}

export const notificationPreferencesService = new NotificationPreferencesService();
