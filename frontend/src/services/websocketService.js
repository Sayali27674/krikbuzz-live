/**
 * WebSocket Service
 * Manages WebSocket connection and message handling for real-time updates
 */

class WebSocketService {
  constructor() {
    this.ws = null;
    this.listeners = {};
    this.connectionState = 'disconnected'; // disconnected, connecting, connected, reconnecting
    this.lastSeq = 0;
    this.matchId = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 10;
    this.reconnectDelay = 1000; // 1 second, exponential backoff
    this.maxReconnectDelay = 30000; // 30 seconds max
    this.messageBuffer = []; // Buffer messages during reconnection
    this.isBuffering = false;
  }

  /**
   * Construct WebSocket URL from API base URL
   * Derives the WebSocket endpoint from VITE_API_BASE_URL to ensure correct backend host/port
   */
  constructWebSocketUrl(matchId, since) {
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
    
    try {
      // Parse the API base URL to extract protocol and host
      const url = new URL(apiBaseUrl);
      
      // Determine WebSocket protocol based on HTTP protocol
      const wsProtocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
      
      // Extract host (hostname:port)
      const wsHost = url.host;
      
      // Construct WebSocket URL to the backend server's /ws endpoint
      const wsUrl = `${wsProtocol}//${wsHost}/ws?matchId=${matchId}&since=${since}`;
      
      console.log(`WebSocket URL: ${wsUrl}`);
      return wsUrl;
    } catch (error) {
      console.error('Failed to parse VITE_API_BASE_URL:', apiBaseUrl, error);
      // Fallback: use localhost:5000 as default
      const protocol = 'ws:';
      const fallbackUrl = `${protocol}//localhost:5000/ws?matchId=${matchId}&since=${since}`;
      console.warn(`Using fallback WebSocket URL: ${fallbackUrl}`);
      return fallbackUrl;
    }
  }

  /**
   * Connect to WebSocket
   */
  connect(matchId, since = 0) {
    if (this.ws) {
      console.warn('WebSocket already connected');
      return;
    }

    this.matchId = matchId;
    this.lastSeq = since;
    this.setConnectionState('connecting');

    // Construct WebSocket URL from backend API base URL
    const url = this.constructWebSocketUrl(matchId, since);

    try {
      this.ws = new WebSocket(url);

      this.ws.onopen = () => this.handleOpen();
      this.ws.onmessage = (event) => this.handleMessage(event);
      this.ws.onerror = (event) => this.handleError(event);
      this.ws.onclose = () => this.handleClose();
    } catch (error) {
      console.error('Failed to create WebSocket:', error);
      this.setConnectionState('error');
      this.scheduleReconnect();
    }
  }

  /**
   * Handle WebSocket open
   */
  handleOpen() {
    console.log('WebSocket connected');
    this.reconnectAttempts = 0;
    this.reconnectDelay = 1000;
    this.setConnectionState('connected');
    this.emit('connected', { matchId: this.matchId });
  }

  /**
   * Handle incoming message
   */
  handleMessage(event) {
    try {
      const message = JSON.parse(event.data);
      this.onMessageReceived(message);
    } catch (error) {
      console.error('Failed to parse WebSocket message:', error);
    }
  }

  /**
   * Handle WebSocket message
   */
  onMessageReceived(message) {
    switch (message.type) {
      case 'connected':
        this.emit('connected', message);
        break;

      case 'ball':
        // Update lastSeq if this is a new ball
        if (message.seq > this.lastSeq) {
          this.lastSeq = message.seq;
        }

        // If we're buffering (during replay), buffer the message
        if (this.isBuffering && message.replay === false) {
          this.messageBuffer.push(message);
        } else {
          this.emit('ball', message);
        }
        break;

      case 'chat_message':
        // Chat messages are always live (not part of replay)
        this.emit('chat_message', message);
        break;

      case 'replay_complete':
        this.isBuffering = false;
        // Flush buffered messages
        while (this.messageBuffer.length > 0) {
          const bufferedMessage = this.messageBuffer.shift();
          this.emit('ball', bufferedMessage);
        }
        this.emit('replay_complete', message);
        break;

      case 'match_status':
        this.emit('match_status', message);
        break;

      case 'error':
        this.emit('error', message);
        break;

      default:
        console.warn('Unknown message type:', message.type);
    }
  }

  /**
   * Handle WebSocket error
   */
  handleError(event) {
    console.error('WebSocket error:', event);
    this.setConnectionState('error');
    this.emit('error', { code: 'CONNECTION_ERROR', message: 'WebSocket connection error' });
  }

  /**
   * Handle WebSocket close
   */
  handleClose() {
    console.log('WebSocket disconnected');
    this.ws = null;

    if (this.connectionState !== 'disconnected') {
      this.setConnectionState('disconnected');
      this.emit('disconnected', {});
      this.scheduleReconnect();
    }
  }

  /**
   * Schedule reconnection attempt
   */
  scheduleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      this.setConnectionState('error');
      this.emit('error', {
        code: 'MAX_RECONNECT_ATTEMPTS',
        message: 'Failed to reconnect after multiple attempts',
      });
      return;
    }

    this.reconnectAttempts++;
    const baseDelay = Math.min(this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1), this.maxReconnectDelay);
    // Add jitter (±10%) to avoid thundering herd when multiple clients reconnect simultaneously
    const jitter = baseDelay * 0.1 * (Math.random() - 0.5) * 2; // ±10%
    const delay = Math.max(baseDelay + jitter, 100); // Ensure delay >= 100ms

    console.log(`Scheduling reconnection attempt ${this.reconnectAttempts} in ${Math.round(delay)}ms`);
    this.setConnectionState('reconnecting');

    setTimeout(() => {
      if (this.ws === null && this.matchId) {
        this.connect(this.matchId, this.lastSeq);
      }
    }, delay);
  }

  /**
   * Register event listener
   */
  on(event, callback) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  /**
   * Unregister event listener
   */
  off(event, callback) {
    if (!this.listeners[event]) {
      return;
    }
    this.listeners[event] = this.listeners[event].filter((cb) => cb !== callback);
  }

  /**
   * Emit event
   */
  emit(event, data) {
    if (this.listeners[event]) {
      this.listeners[event].forEach((callback) => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in event listener for ${event}:`, error);
        }
      });
    }
  }

  /**
   * Set connection state
   */
  setConnectionState(state) {
    if (state !== this.connectionState) {
      this.connectionState = state;
      this.emit('state_changed', { state });
    }
  }

  /**
   * Get connection state
   */
  getConnectionState() {
    return this.connectionState;
  }

  /**
   * Disconnect WebSocket
   */
  disconnect() {
    this.setConnectionState('disconnected');
    if (this.ws) {
      this.ws.close(1000, 'Client disconnect');
      this.ws = null;
    }
    this.listeners = {};
  }

  /**
   * Check if connected
   */
  isConnected() {
    return this.connectionState === 'connected';
  }

  /**
   * Check if reconnecting
   */
  isReconnecting() {
    return this.connectionState === 'reconnecting';
  }

  /**
   * Retry on page visibility change
   */
  handlePageVisibilityChange() {
    if (document.hidden) {
      // Page hidden, we can still receive messages
      console.log('Page hidden, keeping connection alive');
    } else {
      // Page visible again, check connection
      console.log('Page visible, checking WebSocket connection');
      if (!this.isConnected() && !this.isReconnecting() && this.matchId) {
        this.connect(this.matchId, this.lastSeq);
      }
    }
  }

  /**
   * Handle online event
   */
  handleOnline() {
    console.log('Browser is online');
    if (!this.isConnected() && !this.isReconnecting() && this.matchId) {
      this.reconnectAttempts = 0; // Reset attempts on network recovery
      this.connect(this.matchId, this.lastSeq);
    }
  }

  /**
   * Handle offline event
   */
  handleOffline() {
    console.log('Browser is offline');
    this.setConnectionState('disconnected');
  }

  /**
   * Get last received sequence number
   */
  getLastSeq() {
    return this.lastSeq;
  }
}

// Create singleton instance
const websocketService = new WebSocketService();

// Handle page visibility changes
document.addEventListener('visibilitychange', () => {
  websocketService.handlePageVisibilityChange();
});

// Handle online/offline events
window.addEventListener('online', () => {
  websocketService.handleOnline();
});

window.addEventListener('offline', () => {
  websocketService.handleOffline();
});

export default websocketService;
