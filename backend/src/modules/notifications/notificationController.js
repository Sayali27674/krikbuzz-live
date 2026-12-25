/**
 * Notification Controller
 * HTTP handlers for notification endpoints
 */

import { pushProvider } from './pushProvider.js';
import { pushSubscriptionService } from './pushSubscriptionService.js';
import { notificationPreferencesService } from './notificationPreferencesService.js';

/**
 * GET /api/notifications/vapid-public-key
 * Get public VAPID key
 */
export const getVapidPublicKey = (req, res) => {
  try {
    const key = pushProvider.getPublicKey();

    if (!key) {
      return res.status(503).json({
        success: false,
        message: 'Push notifications not configured',
        error: 'NOT_CONFIGURED',
        statusCode: 503,
      });
    }

    return res.json({
      success: true,
      data: {
        publicKey: key,
      },
    });
  } catch (error) {
    console.error('Error getting VAPID key:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: 'INTERNAL_ERROR',
      statusCode: 500,
    });
  }
};

/**
 * POST /api/notifications/subscribe
 * Register push subscription
 */
export const subscribe = async (req, res) => {
  try {
    const { userId } = req.user;
    const { subscription } = req.body;

    if (!subscription || !subscription.endpoint) {
      return res.status(400).json({
        success: false,
        message: 'Invalid subscription data',
        error: 'INVALID_DATA',
        statusCode: 400,
      });
    }

    await pushSubscriptionService.registerSubscription(userId, subscription);

    return res.json({
      success: true,
      data: {
        message: 'Successfully subscribed to notifications',
      },
    });
  } catch (error) {
    console.error('Error subscribing:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to subscribe',
      error: 'SUBSCRIPTION_FAILED',
      statusCode: 500,
    });
  }
};

/**
 * DELETE /api/notifications/unsubscribe
 * Unsubscribe from notifications
 */
export const unsubscribe = async (req, res) => {
  try {
    const { userId } = req.user;
    const { endpoint } = req.body;

    if (!endpoint) {
      return res.status(400).json({
        success: false,
        message: 'Endpoint required',
        error: 'MISSING_ENDPOINT',
        statusCode: 400,
      });
    }

    await pushSubscriptionService.unsubscribe(userId, endpoint);

    return res.json({
      success: true,
      data: {
        message: 'Successfully unsubscribed',
      },
    });
  } catch (error) {
    console.error('Error unsubscribing:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to unsubscribe',
      error: 'UNSUBSCRIBE_FAILED',
      statusCode: 500,
    });
  }
};

/**
 * GET /api/notifications/preferences
 * Get notification preferences
 */
export const getPreferences = async (req, res) => {
  try {
    const { userId } = req.user;

    const prefs = await notificationPreferencesService.getPreferences(userId);

    return res.json({
      success: true,
      data: prefs,
    });
  } catch (error) {
    console.error('Error getting preferences:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to get preferences',
      error: 'GET_FAILED',
      statusCode: 500,
    });
  }
};

/**
 * PUT /api/notifications/preferences
 * Update notification preferences
 */
export const updatePreferences = async (req, res) => {
  try {
    const { userId } = req.user;
    const { wickets, matchStart, matchComplete, importantEvents } = req.body;

    // Build update object with only provided fields
    const updates = {};
    if (wickets !== undefined) updates.wickets = wickets;
    if (matchStart !== undefined) updates.matchStart = matchStart;
    if (matchComplete !== undefined) updates.matchComplete = matchComplete;
    if (importantEvents !== undefined) updates.importantEvents = importantEvents;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No preferences to update',
        error: 'NO_UPDATES',
        statusCode: 400,
      });
    }

    const prefs = await notificationPreferencesService.updatePreferences(
      userId,
      updates
    );

    return res.json({
      success: true,
      data: prefs,
    });
  } catch (error) {
    console.error('Error updating preferences:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update preferences',
      error: 'UPDATE_FAILED',
      statusCode: 500,
    });
  }
};
