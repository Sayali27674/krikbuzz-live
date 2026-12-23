/**
 * ChatMessage Component
 * Displays individual chat message
 */

import React from 'react';
import { formatDistanceToNow } from 'date-fns';

export const ChatMessage = ({ message, isCurrentUser = false }) => {
  const handleUserClick = () => {
    // Navigate to user profile or show user info
    // TODO: Implement user profile navigation
  };

  return (
    <div className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} mb-3`}>
      <div
        className={`flex gap-2 max-w-xs lg:max-w-md ${
          isCurrentUser ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        {/* Avatar */}
        <div
          className={`flex-shrink-0 w-8 h-8 rounded-full ${
            isCurrentUser ? 'bg-cricket-blue' : 'bg-dark-700'
          } flex items-center justify-center`}
        >
          <span className="text-xs font-semibold text-dark-100">
            {message.user?.username?.charAt(0).toUpperCase() || 'U'}
          </span>
        </div>

        {/* Message content */}
        <div className={`flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'}`}>
          {/* Username and time */}
          <div className="flex gap-2 items-center mb-1">
            <button
              onClick={handleUserClick}
              className="text-xs font-semibold text-cricket-blue hover:text-cricket-blue/80 transition"
            >
              {message.user?.username || 'Anonymous'}
            </button>
            <span className="text-xs text-dark-500">
              {formatDistanceToNow(new Date(message.createdAt), { addSuffix: true })}
            </span>
          </div>

          {/* Message text */}
          <div
            className={`px-3 py-2 rounded-lg ${
              isCurrentUser
                ? 'bg-cricket-blue text-dark-100 rounded-br-none'
                : 'bg-dark-700 text-dark-200 rounded-bl-none'
            }`}
          >
            <p className="text-sm break-words">{message.text}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
