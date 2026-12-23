/**
 * useMatchChat Hook
 * Manages chat state, WebSocket integration, and message handling
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { chatService } from '../services/chatService';
import websocketService from '../services/websocketService';
import { useAuth } from './useAuth';

export const useMatchChat = (matchId) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(null);
  const messagesEndRef = useRef(null);
  const loadedInitialRef = useRef(false);

  // Load initial chat history
  useEffect(() => {
    if (!matchId || loadedInitialRef.current) return;

    const loadChatHistory = async () => {
      try {
        setLoading(true);
        const result = await chatService.getChatHistory(matchId, 50);
        if (result.success) {
          setMessages(result.messages);
          setError(null);
        } else {
          setError(result.message || 'Failed to load chat history');
        }
      } catch (err) {
        console.error('Error loading chat history:', err);
        setError('Failed to load chat history');
      } finally {
        setLoading(false);
        loadedInitialRef.current = true;
      }
    };

    loadChatHistory();
  }, [matchId]);

  // Set up WebSocket listener for new messages
  useEffect(() => {
    if (!matchId) return;

    const handleChatMessage = (message) => {
      // Add new chat message
      setMessages((prev) => {
        // Avoid duplicates
        const exists = prev.some((m) => m.id === message.data.id);
        if (exists) return prev;
        return [...prev, message.data];
      });
    };

    websocketService.on('chat_message', handleChatMessage);

    return () => {
      // Unsubscribe from chat messages (note: websocketService doesn't have unsubscribe, 
      // but listeners are cleared on disconnect)
    };
  }, [matchId]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Send message
  const sendMessage = useCallback(
    async (text) => {
      if (!text.trim() || !user) {
        return { success: false, message: 'Please log in to send messages' };
      }

      setSending(true);
      setSendError(null);

      try {
        const result = await chatService.sendMessage(matchId, text);

        if (result.success) {
          // Message will appear via WebSocket broadcast, no need to add locally
          // But in case we're offline, add it optimistically
          if (websocketService.getConnectionState() !== 'connected') {
            setMessages((prev) => [...prev, result.message]);
          }
          return { success: true };
        } else {
          setSendError(result.message);
          return { success: false, message: result.message, errorCode: result.error };
        }
      } catch (err) {
        const message = err.message || 'Failed to send message';
        setSendError(message);
        return { success: false, message };
      } finally {
        setSending(false);
      }
    },
    [matchId, user]
  );

  // Load more messages (for pagination)
  const loadMore = useCallback(async () => {
    if (messages.length === 0) return;

    try {
      const oldestMessage = messages[0];
      const result = await chatService.getChatHistory(matchId, 50, oldestMessage.id);

      if (result.success && result.messages.length > 0) {
        setMessages((prev) => [...result.messages, ...prev]);
      }
    } catch (err) {
      console.error('Error loading more messages:', err);
    }
  }, [matchId, messages]);

  // Clear send error after 5 seconds
  useEffect(() => {
    if (sendError) {
      const timer = setTimeout(() => setSendError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [sendError]);

  return {
    messages,
    loading,
    error,
    sending,
    sendError,
    sendMessage,
    loadMore,
    messagesEndRef,
    isConnected: websocketService.isConnected(),
  };
};
