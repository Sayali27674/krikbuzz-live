/**
 * ChatPanel Component
 * Main chat interface for match discussions
 */

import React, { useEffect, useRef } from 'react';
import { Loader, AlertCircle, Users } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useMatchChat } from '../../hooks/useMatchChat';
import { ChatMessage } from './ChatMessage';
import { ChatInput } from './ChatInput';

export const ChatPanel = ({ matchId }) => {
  const { user } = useAuth();
  const {
    messages,
    loading,
    error,
    sending,
    sendError,
    sendMessage,
    loadMore,
    messagesEndRef,
    isConnected,
  } = useMatchChat(matchId);

  const chatContainerRef = useRef(null);
  const shouldAutoScroll = useRef(true);

  // Handle scroll to track if user is at bottom
  const handleScroll = () => {
    if (!chatContainerRef.current) return;

    const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
    // User is at bottom if within 50px
    shouldAutoScroll.current = scrollHeight - scrollTop - clientHeight < 50;
  };

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (shouldAutoScroll.current && chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  if (!user) {
    return (
      <div className="bg-dark-800 border border-dark-700 rounded-lg flex flex-col h-full">
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center">
            <AlertCircle className="w-8 h-8 text-dark-500 mx-auto mb-3" />
            <p className="text-dark-400 text-sm">Please log in to participate in chat</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-dark-800 border border-dark-700 rounded-lg flex flex-col h-full">
      {/* Header */}
      <div className="bg-dark-700 border-b border-dark-600 px-4 py-3 rounded-t-lg flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users size={18} className="text-cricket-blue" />
          <h3 className="text-dark-100 font-semibold">Match Chat</h3>
        </div>
        <div
          className={`w-2 h-2 rounded-full ${
            isConnected ? 'bg-green-500 animate-pulse' : 'bg-dark-500'
          }`}
        />
      </div>

      {/* Messages container */}
      <div
        ref={chatContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-4 space-y-1"
      >
        {/* Loading state */}
        {loading && messages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <Loader className="w-8 h-8 text-cricket-blue animate-spin mx-auto mb-2" />
              <p className="text-dark-400 text-sm">Loading chat...</p>
            </div>
          </div>
        )}

        {/* Error state */}
        {error && messages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center bg-red-900/20 border border-red-700/30 rounded p-4">
              <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          </div>
        )}

        {/* Empty state */}
        {messages.length === 0 && !loading && !error && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <Users className="w-12 h-12 text-dark-600 mx-auto mb-2 opacity-50" />
              <p className="text-dark-400 text-sm">No messages yet. Be the first to chat!</p>
            </div>
          </div>
        )}

        {/* Load more button */}
        {messages.length > 0 && (
          <div className="flex justify-center py-2">
            <button
              onClick={loadMore}
              className="text-xs text-cricket-blue hover:text-cricket-blue/80 transition"
            >
              Load earlier messages
            </button>
          </div>
        )}

        {/* Messages */}
        {messages.map((message) => (
          <ChatMessage
            key={message.id}
            message={message}
            isCurrentUser={message.userId === user.id}
          />
        ))}

        {/* Auto-scroll anchor */}
        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <ChatInput
        onSendMessage={sendMessage}
        sending={sending}
        error={sendError}
        isConnected={isConnected}
        disabled={!user}
      />
    </div>
  );
};
