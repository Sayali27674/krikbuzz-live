/**
 * useMatchWebSocket Hook
 * Manages WebSocket connection and real-time match updates
 */

import { useEffect, useCallback, useRef } from 'react';
import websocketService from '../services/websocketService';

export const useMatchWebSocket = (matchId, since = 0) => {
  const connectionStateRef = useRef('disconnected');
  const lastSeqRef = useRef(since);

  const handleConnected = useCallback((data) => {
    console.log('WebSocket connected:', data);
  }, []);

  const handleBall = useCallback((data) => {
    if (data.seq) {
      lastSeqRef.current = data.seq;
    }
  }, []);

  const handleReplayComplete = useCallback((data) => {
    console.log('Replay complete, lastSeq:', data.lastSeq);
  }, []);

  const handleMatchStatus = useCallback((data) => {
    console.log('Match status update:', data);
  }, []);

  const handleError = useCallback((error) => {
    console.error('WebSocket error:', error);
  }, []);

  const handleDisconnected = useCallback(() => {
    console.log('WebSocket disconnected');
  }, []);

  const handleStateChanged = useCallback((data) => {
    connectionStateRef.current = data.state;
  }, []);

  useEffect(() => {
    if (!matchId) return;

    // Set up event listeners
    websocketService.on('connected', handleConnected);
    websocketService.on('ball', handleBall);
    websocketService.on('replay_complete', handleReplayComplete);
    websocketService.on('match_status', handleMatchStatus);
    websocketService.on('error', handleError);
    websocketService.on('disconnected', handleDisconnected);
    websocketService.on('state_changed', handleStateChanged);

    // Connect to WebSocket
    websocketService.connect(matchId, since);

    // Cleanup on unmount
    return () => {
      websocketService.disconnect();
    };
  }, [matchId, since, handleConnected, handleBall, handleReplayComplete, handleMatchStatus, handleError, handleDisconnected, handleStateChanged]);

  return {
    getConnectionState: () => websocketService.getConnectionState(),
    isConnected: () => websocketService.isConnected(),
    isReconnecting: () => websocketService.isReconnecting(),
    getLastSeq: () => websocketService.getLastSeq(),
    service: websocketService,
  };
};
