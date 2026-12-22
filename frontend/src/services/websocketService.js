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

    // Determine protocol based on current location
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const url = `${protocol}//${host}/ws?matchId=${matchId}&since=${since}`;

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
    const delay = Math.min(this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1), this.maxReconnectDelay);

    console.log(`Scheduling reconnection attempt ${this.reconnectAttempts} in ${delay}ms`);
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
