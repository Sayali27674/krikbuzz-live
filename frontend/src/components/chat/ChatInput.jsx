/**
 * ChatInput Component
 * Input field and send button for chat messages
 */

import React, { useState, useRef, useEffect } from 'react';
import { Send, AlertCircle, AlertTriangle } from 'lucide-react';

const MAX_MESSAGE_LENGTH = 500;
const RATE_LIMIT_WARNING_MS = 10000;

export const ChatInput = ({
  onSendMessage,
  sending = false,
  error = null,
  isConnected = true,
  disabled = false,
}) => {
  const [text, setText] = useState('');
  const [charCount, setCharCount] = useState(0);
  const textareaRef = useRef(null);
  const [showRateLimitWarning, setShowRateLimitWarning] = useState(false);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + 'px';
    }
  }, [text]);

  const handleChange = (e) => {
    const value = e.target.value.slice(0, MAX_MESSAGE_LENGTH);
    setText(value);
    setCharCount(value.length);
  };

  const handleSend = async () => {
    if (!text.trim() || sending || disabled || !isConnected) {
      return;
    }

    const result = await onSendMessage(text.trim());

    if (result.success) {
      setText('');
      setCharCount(0);
      setShowRateLimitWarning(false);
    } else if (result.errorCode === 'RATE_LIMITED') {
      setShowRateLimitWarning(true);
      setTimeout(() => setShowRateLimitWarning(false), RATE_LIMIT_WARNING_MS);
    }
  };

  const handleKeyDown = (e) => {
    // Send on Ctrl+Enter or Cmd+Enter
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSend();
    }

    // Allow Shift+Enter for new line
    if (e.shiftKey && e.key === 'Enter') {
      return;
    }

    // Send on Enter (mobile friendly)
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const isDisabled = sending || disabled || !isConnected || !text.trim();

  return (
    <div className="bg-dark-800 border-t border-dark-700 p-4">
      {/* Connection warning */}
      {!isConnected && (
        <div className="bg-yellow-900/50 border border-yellow-700/50 rounded mb-3 p-2 flex items-center gap-2">
          <AlertTriangle size={16} className="text-yellow-500 flex-shrink-0" />
          <p className="text-xs text-yellow-200">
            Offline - messages will sync when reconnected
          </p>
        </div>
      )}

      {/* Rate limit warning */}
      {showRateLimitWarning && (
        <div className="bg-red-900/50 border border-red-700/50 rounded mb-3 p-2 flex items-center gap-2">
          <AlertTriangle size={16} className="text-red-500 flex-shrink-0" />
          <p className="text-xs text-red-200">
            Sending too fast. Please wait a moment before sending another message.
          </p>
        </div>
      )}

      {/* Send error */}
      {error && (
        <div className="bg-red-900/50 border border-red-700/50 rounded mb-3 p-2 flex items-center gap-2">
          <AlertCircle size={16} className="text-red-500 flex-shrink-0" />
          <p className="text-xs text-red-200">{error}</p>
        </div>
      )}

      {/* Input area */}
      <div className="flex gap-3">
        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder="Type a message... (Ctrl+Enter to send)"
            disabled={disabled || !isConnected}
            className={`w-full bg-dark-700 border border-dark-600 rounded px-3 py-2 text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:border-cricket-blue focus:ring-1 focus:ring-cricket-blue resize-none transition ${
              disabled || !isConnected ? 'opacity-50 cursor-not-allowed' : ''
            }`}
            rows="1"
            style={{ maxHeight: '120px', minHeight: '40px' }}
          />

          {/* Character counter */}
          <div
            className={`absolute bottom-2 right-3 text-xs ${
              charCount > MAX_MESSAGE_LENGTH * 0.9 ? 'text-cricket-red' : 'text-dark-500'
            }`}
          >
            {charCount}/{MAX_MESSAGE_LENGTH}
          </div>
        </div>

        {/* Send button */}
        <button
          onClick={handleSend}
          disabled={isDisabled}
          className={`flex-shrink-0 w-10 h-10 rounded flex items-center justify-center transition ${
            isDisabled
              ? 'bg-dark-700 text-dark-500 cursor-not-allowed'
              : 'bg-cricket-blue text-dark-100 hover:bg-cricket-blue/90 active:scale-95'
          }`}
          title={
            !isConnected
              ? 'Offline - cannot send messages'
              : sending
              ? 'Sending...'
              : text.trim()
              ? 'Send message (Ctrl+Enter)'
              : 'Type a message first'
          }
        >
          <Send size={18} />
        </button>
      </div>

      {/* Keyboard hint */}
      <p className="text-xs text-dark-500 mt-2">
        Press <kbd className="px-1 py-0.5 bg-dark-700 rounded text-dark-300">Ctrl+Enter</kbd> or{' '}
        <kbd className="px-1 py-0.5 bg-dark-700 rounded text-dark-300">Shift+Enter</kbd> for new line
      </p>
    </div>
  );
};
