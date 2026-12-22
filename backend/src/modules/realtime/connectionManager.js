/**
 * Connection Manager
 * Tracks and manages WebSocket connections by match
 */

export class ConnectionManager {
  constructor() {
    // matchId -> Set<ConnectionInfo>
    this.connections = new Map();
  }

  /**
   * Register a new connection
   */
  addConnection(matchId, ws, clientId, lastSeq) {
    if (!this.connections.has(matchId)) {
      this.connections.set(matchId, new Set());
    }

    const connectionInfo = {
      ws,
      clientId,
      lastSeq,
      createdAt: Date.now(),
      isAlive: true,
      bufferedEvents: [], // Events received during replay
    };

    this.connections.get(matchId).add(connectionInfo);
    return connectionInfo;
  }

  /**
   * Remove a connection
   */
  removeConnection(matchId, ws) {
    const matchConnections = this.connections.get(matchId);
    if (!matchConnections) return;

    for (const conn of matchConnections) {
      if (conn.ws === ws) {
        matchConnections.delete(conn);
        break;
      }
    }

    // Clean up empty match set
    if (matchConnections.size === 0) {
      this.connections.delete(matchId);
    }
  }

  /**
   * Get all connections for a match
   */
  getConnections(matchId) {
    return this.connections.get(matchId) || new Set();
  }

  /**
   * Check if any connections exist for a match
   */
  hasConnections(matchId) {
    const connections = this.connections.get(matchId);
    return connections && connections.size > 0;
  }

  /**
   * Broadcast message to all connections for a match
   */
  broadcastToMatch(matchId, message) {
    const connections = this.getConnections(matchId);
    let successCount = 0;
    let errorCount = 0;

    for (const conn of connections) {
      try {
        if (conn.ws.readyState === 1) { // OPEN
          conn.ws.send(JSON.stringify(message));
          successCount++;
        } else {
          errorCount++;
        }
      } catch (error) {
        errorCount++;
        console.error('Failed to send message to client:', error.message);
      }
    }

    return { successCount, errorCount };
  }

  /**
   * Send message to a specific connection
   */
  sendToConnection(conn, message) {
    try {
      if (conn.ws.readyState === 1) { // OPEN
        conn.ws.send(JSON.stringify(message));
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to send message to connection:', error.message);
      return false;
    }
  }

  /**
   * Buffer an event for a connection (during replay)
   */
  bufferEvent(conn, event) {
    conn.bufferedEvents.push(event);
  }

  /**
   * Get buffered events and clear the buffer
   */
  getAndClearBuffer(conn) {
    const events = conn.bufferedEvents;
    conn.bufferedEvents = [];
    return events;
  }

  /**
   * Update connection heartbeat
   */
  updateHeartbeat(conn) {
    conn.isAlive = true;
  }

  /**
   * Check and remove dead connections (for heartbeat cleanup)
   */
  cleanupDeadConnections(matchId) {
    const connections = this.getConnections(matchId);
    const toRemove = [];

    for (const conn of connections) {
      if (!conn.isAlive) {
        toRemove.push(conn.ws);
      } else {
        conn.isAlive = false;
      }
    }

    toRemove.forEach((ws) => this.removeConnection(matchId, ws));
    return toRemove.length;
  }

  /**
   * Get connection statistics
   */
  getStats() {
    const stats = {
      totalMatches: this.connections.size,
      totalConnections: 0,
      byMatch: {},
    };

    for (const [matchId, connections] of this.connections) {
      stats.byMatch[matchId] = connections.size;
      stats.totalConnections += connections.size;
    }

    return stats;
  }

  /**
   * Close all connections
   */
  closeAll() {
    for (const [matchId, connections] of this.connections) {
      for (const conn of connections) {
        try {
          conn.ws.close(1000, 'Server shutdown');
        } catch (error) {
          console.error('Error closing connection:', error.message);
        }
      }
    }
    this.connections.clear();
  }
}

export const connectionManager = new ConnectionManager();
