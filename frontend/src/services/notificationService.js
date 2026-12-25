/**
 * Notification Service
 * Handles Web Push notifications for PWA
 */

import api from './api.js';

class NotificationService {
  constructor() {
    this.registration = null;
    this.vapidPublicKey = null;
  }

  /**
   * Check if browser supports notifications
   */
  isSupported() {
    return (
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window
    );
  }

  /**
   * Initialize notification service
   */
  async init() {
    if (!this.isSupported()) {
      console.warn('Push notifications not supported');
      return false;
    }

    try {
      // Register service worker
      this.registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/',
      });
      console.log('Service worker registered');

      // Get VAPID public key from backend
      await this.getVAPIDPublicKey();

      return true;
    } catch (error) {
      console.error('Failed to initialize notifications:', error);
      return false;
    }
  }

  /**
   * Get VAPID public key from backend
   */
  async getVAPIDPublicKey() {
    try {
      const response = await api.get('/notifications/vapid-public-key');
      this.vapidPublicKey = response.data.data.publicKey;
      return this.vapidPublicKey;
    } catch (error) {
      console.error('Failed to get VAPID public key:', error);
      return null;
    }
  }

  /**
   * Check if user has granted notification permission
   */
  hasPermission() {
    return Notification.permission === 'granted';
  }

  /**
   * Request notification permission
   */
  async requestPermission() {
    if (!this.isSupported()) {
      return false;
    }

    try {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    } catch (error) {
      console.error('Failed to request notification permission:', error);
      return false;
    }
  }

  /**
   * Subscribe to push notifications
   */
  async subscribe() {
    if (!this.isSupported() || !this.hasPermission()) {
      return null;
    }

    try {
      if (!this.registration) {
        this.registration = await navigator.serviceWorker.ready;
      }

      // Check if already subscribed
      const existing = await this.registration.pushManager.getSubscription();
      if (existing) {
        console.log('Already subscribed to push notifications');
        return existing;
      }

      // Subscribe
      const subscription = await this.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.vapidPublicKey,
      });

      // Send subscription to backend
      await this.sendSubscriptionToBackend(subscription);

      return subscription;
    } catch (error) {
      console.error('Failed to subscribe to push notifications:', error);
      return null;
    }
  }

  /**
   * Send subscription to backend
   */
  async sendSubscriptionToBackend(subscription) {
    try {
      const response = await api.post('/notifications/subscribe', {
        subscription: subscription.toJSON(),
      });
      return response.data;
    } catch (error) {
      console.error('Failed to register subscription:', error);
      throw error;
    }
  }

  /**
   * Unsubscribe from push notifications
   */
  async unsubscribe() {
    try {
      if (!this.registration) {
        this.registration = await navigator.serviceWorker.ready;
      }

      const subscription = await this.registration.pushManager.getSubscription();
      if (subscription) {
        await subscription.unsubscribe();

        // Notify backend
        await api.delete('/notifications/unsubscribe');

        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to unsubscribe:', error);
      return false;
    }
  }

  /**
   * Get current subscription
   */
  async getSubscription() {
    try {
      if (!this.registration) {
        this.registration = await navigator.serviceWorker.ready;
      }

      return await this.registration.pushManager.getSubscription();
    } catch (error) {
      console.error('Failed to get subscription:', error);
      return null;
    }
  }

  /**
   * Get notification preferences
   */
  async getPreferences() {
    try {
      const response = await api.get('/notifications/preferences');
      return response.data.data;
    } catch (error) {
      console.error('Failed to get notification preferences:', error);
      return null;
    }
  }

  /**
   * Update notification preferences
   */
  async updatePreferences(preferences) {
    try {
      const response = await api.put('/notifications/preferences', preferences);
      return response.data.data;
    } catch (error) {
      console.error('Failed to update notification preferences:', error);
      throw error;
    }
  }

  /**
   * Test notification (dev only)
   */
  async testNotification() {
    if (!this.registration) {
      console.warn('Service worker not registered');
      return;
    }

    try {
      await this.registration.showNotification('Krikbuzz Test', {
        body: 'This is a test notification',
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: 'test-notification',
      });
    } catch (error) {
      console.error('Failed to show test notification:', error);
    }
  }
}

export const notificationService = new NotificationService();
