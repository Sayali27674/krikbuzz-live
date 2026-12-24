/**
 * WebSocket Server
 * Real-time match updates using WebSocket
 */

import { WebSocketServer } from 'ws';
import { connectionManager } from './connectionManager.js';
import { replayService } from './replayService.js';
import { matchBroadcaster } from './matchBroadcaster.js';
import { WebSocketValidator } from './websocketValidator.js';
import { WebSocketAuth } from './websocketAuth.js';

export class WebSocketServerManager {
  constructor(httpServer) {
    this.wss = new WebSocketServer({ noServer: true });
    this.httpServer = httpServer;
    this.replayInProgress = new Map(); // matchId -> Set<clientId> for in-progress replays
  }

  /**
   * Initialize WebSocket server
   */
  initialize() {
    // Handle HTTP upgrade requests
    this.httpServer.on('upgrade', (req, socket, head) => {
      this.handleUpgrade(req, socket, head);
    });

    // Handle new connections
    this.wss.on('connection', (ws, req) => {
      this.handleConnection(ws, req);
    });

    // Heartbeat to detect dead connections
    this.startHeartbeat();

    console.log('✓ WebSocket server initialized on /ws');
  }

  /**
   * Handle HTTP upgrade to WebSocket
   */
  handleUpgrade(req, socket, head) {
    const url = req.url;

    // Validate parameters
    const validation = WebSocketValidator.validateConnectionParams(url);
    if (!validation.valid) {
      socket.write('HTTP/1.1 400 Bad Request\r\n\r\n');
      socket.destroy();
      return;
    }

    const { matchId, since } = validation.params;

    // Verify match exists
    this.verifyMatchExists(matchId, (exists) => {
      if (!exists) {
        socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
        socket.destroy();
        return;
      }

      // Accept the connection
      this.wss.handleUpgrade(req, socket, head, (ws) => {
        ws.matchId = matchId;
        ws.since = since;
        ws.clientId = WebSocketAuth.generateClientId();
        this.wss.emit('connection', ws, req);
      });
    });
  }

  /**
   * Handle new WebSocket connection
   */
  async handleConnection(ws, req) {
    const matchId = ws.matchId;
    const since = ws.since;
    const clientId = ws.clientId;

    console.log(`Client ${clientId} connecting to match ${matchId} from seq ${since}`);

    // Add connection to manager
    const connInfo = connectionManager.addConnection(matchId, ws, clientId, since);

    // Send connection confirmation
    const connMessage = {
      type: 'connected',
      matchId,
      lastSeq: since,
    };
    connectionManager.sendToConnection(connInfo, connMessage);

    // Start replay process (race-safe)
    await this.startRaceSafeReplay(matchId, connInfo, since);

    // Set up handlers
    ws.on('message', (data) => this.handleMessage(ws, data, connInfo));
    ws.on('close', () => this.handleClose(ws, matchId));
    ws.on('error', (error) => this.handleError(ws, error));
    ws.on('pong', () => connectionManager.updateHeartbeat(connInfo));
  }

  /**
   * Start race-safe replay
   * Prevents missing deliveries between replay and live subscription
   */
  async startRaceSafeReplay(matchId, connInfo, since) {
    const clientId = connInfo.clientId;

    // Mark replay in progress
    if (!this.replayInProgress.has(matchId)) {
      this.replayInProgress.set(matchId, new Set());
    }
    this.replayInProgress.get(matchId).add(clientId);

    try {
      // 1. Get high-water mark (establishes replay boundary)
      const highWater = await replayService.getHighWaterMark(matchId);

      // 2. Query all missed deliveries up to high-water mark
      if (since < highWater) {
        const replayBalls = await replayService.getReplayBalls(matchId, since, highWater);

        // 3. Send replay balls to client
        for (const ball of replayBalls) {
          const message = {
            type: 'ball',
            matchId,
            seq: ball.seq,
            data: {
              overNumber: ball.overNumber,
              ballInOver: ball.ballInOver,
              batter: ball.batter,
              bowler: ball.bowler,
              batterRuns: ball.batterRuns,
              extraRuns: ball.extraRuns,
              totalRuns: ball.totalRuns,
              extraType: ball.extraType,
              isLegal: ball.isLegal,
              isWicket: ball.isWicket,
              wicketType: ball.wicketType,
              dismissedPlayer: ball.dismissedPlayer,
              commentary: ball.commentary,
            },
            replay: true,
          };

          connectionManager.sendToConnection(connInfo, message);
        }

        // Update connection state
        connInfo.lastSeq = highWater;
      }

      // 4. After replay, flush any buffered live events
      const bufferedEvents = connectionManager.getAndClearBuffer(connInfo);
      for (const event of bufferedEvents) {
        // Only send if it's after the high-water mark
        if (event.seq > highWater) {
          connectionManager.sendToConnection(connInfo, event);
          connInfo.lastSeq = event.seq;
        }
      }

      // 5. Replay complete marker
      const replayCompleteMessage = {
        type: 'replay_complete',
        matchId,
        lastSeq: connInfo.lastSeq,
      };
      connectionManager.sendToConnection(connInfo, replayCompleteMessage);
    } catch (error) {
      console.error(`Error during replay for client ${clientId}:`, error.message);

      const errorMessage = {
        type: 'error',
        code: 'REPLAY_FAILED',
        message: 'Failed to retrieve message history',
      };
      connectionManager.sendToConnection(connInfo, errorMessage);
    } finally {
      // Mark replay complete
      this.replayInProgress.get(matchId)?.delete(clientId);
      if (this.replayInProgress.get(matchId)?.size === 0) {
        this.replayInProgress.delete(matchId);
      }
    }
  }

  /**
   * Handle incoming WebSocket message
   */
  async handleMessage(ws, data, connInfo) {
    try {
      // Validate message size
      if (!WebSocketValidator.validateMessageSize(data)) {
        const errorMsg = {
          type: 'error',
          code: 'MESSAGE_TOO_LARGE',
          message: 'Message exceeds maximum size',
        };
        connectionManager.sendToConnection(connInfo, errorMsg);
        return;
      }

      // For now, we only support server->client messages
      // Client messages are reserved for future features (predictions, chat, etc.)
      // Silently ignore client messages for Phase 3
    } catch (error) {
      console.error('Error handling message:', error.message);
    }
  }

  /**
   * Handle WebSocket close
   */
  handleClose(ws, matchId) {
    connectionManager.removeConnection(matchId, ws);
    console.log(`Client disconnected from match ${matchId}`);
  }

  /**
   * Handle WebSocket error
   */
  handleError(ws, error) {
    console.error('WebSocket error:', error.message);
  }

  /**
   * Verify match exists (async wrapper for compatibility)
   */
  async verifyMatchExists(matchId, callback) {
    try {
      const exists = await replayService.matchExists(matchId);
      callback(exists);
    } catch (error) {
      console.error('Error verifying match:', error.message);
      callback(false);
    }
  }

  /**
   * Start heartbeat to detect dead connections
   */
  startHeartbeat() {
    setInterval(() => {
      this.wss.clients.forEach((ws) => {
        if (!ws.isAlive) {
          ws.terminate();
          return;
        }

        ws.isAlive = false;
        ws.ping();
      });
    }, 30000); // Every 30 seconds
  }

  /**
   * Broadcast a new ball to all subscribers of a match
   * Called from scoring service after persistence
   */
  broadcastBall(matchId, ballData) {
    const result = matchBroadcaster.broadcastBall(matchId, ballData);
    console.log(`Broadcasted ball seq=${ballData.seq} to match ${matchId}: ${result.successCount} clients`);
    return result;
  }

  /**
   * Broadcast a new chat message to all subscribers of a match
   * Called from chat service after moderation approval and persistence
   */
  broadcastChatMessage(matchId, message) {
    const chatMessage = {
      type: 'chat_message',
      matchId,
      data: {
        id: message.id,
        userId: message.userId,
        text: message.text,
        status: message.status,
        createdAt: message.createdAt,
      },
    };

    const result = connectionManager.broadcastToMatch(matchId, chatMessage);
    console.log(`Broadcasted chat message id=${message.id} to match ${matchId}: ${result.successCount} clients`);
    return result;
  }

  /**
   * Broadcast AI commentary to all subscribers of a match
   * Called from commentary service after generation and persistence
   */
  broadcastAICommentary(matchId, commentary) {
    const aiCommentaryMessage = {
      type: 'ai_commentary',
      matchId,
      data: {
        id: commentary.id,
        ballNumber: commentary.ballNumber,
        text: commentary.text,
        createdAt: commentary.createdAt,
      },
    };

    const result = connectionManager.broadcastToMatch(matchId, aiCommentaryMessage);
    console.log(`Broadcasted AI commentary for ball ${commentary.ballNumber} to match ${matchId}: ${result.successCount} clients`);
    return result;
  }

  /**
   * Close all connections (for graceful shutdown)
   */
  closeAll() {
    connectionManager.closeAll();
    console.log('All WebSocket connections closed');
  }

  /**
   * Get WebSocket statistics
   */
  getStats() {
    return {
      wsConnections: connectionManager.getStats(),
      replayInProgress: Array.from(this.replayInProgress.entries()).reduce((acc, [matchId, clients]) => {
        acc[matchId] = clients.size;
        return acc;
      }, {}),
    };
  }
}

let wsServer = null;

/**
 * Initialize WebSocket server on HTTP server
 */
export function initializeWebSocketServer(httpServer) {
  wsServer = new WebSocketServerManager(httpServer);
  wsServer.initialize();
  return wsServer;
}

/**
 * Get WebSocket server instance
 */
export function getWebSocketServer() {
  return wsServer;
}
