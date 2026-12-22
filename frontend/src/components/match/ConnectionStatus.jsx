import React, { useState, useEffect } from 'react';
import { Wifi, WifiOff, AlertCircle, Loader } from 'lucide-react';
import websocketService from '../../services/websocketService';

export const ConnectionStatus = () => {
  const [state, setState] = useState('disconnected');

  useEffect(() => {
    const handleStateChange = (data) => {
      setState(data.state);
    };

    websocketService.on('state_changed', handleStateChange);

    // Set initial state
    setState(websocketService.getConnectionState());

    return () => {
      // Cleanup listeners if needed
    };
  }, []);

  const getStatusDisplay = () => {
    switch (state) {
      case 'connected':
        return {
          icon: <Wifi size={16} className="text-green-500" />,
          text: 'Live',
          bg: 'bg-green-900/30',
          border: 'border-green-700',
        };
      case 'connecting':
        return {
          icon: <Loader size={16} className="text-blue-500 animate-spin" />,
          text: 'Connecting...',
          bg: 'bg-blue-900/30',
          border: 'border-blue-700',
        };
      case 'reconnecting':
        return {
          icon: <Loader size={16} className="text-yellow-500 animate-spin" />,
          text: 'Reconnecting...',
          bg: 'bg-yellow-900/30',
          border: 'border-yellow-700',
        };
      case 'disconnected':
        return {
          icon: <WifiOff size={16} className="text-dark-400" />,
          text: 'Offline',
          bg: 'bg-dark-800',
          border: 'border-dark-700',
        };
      case 'error':
        return {
          icon: <AlertCircle size={16} className="text-red-500" />,
          text: 'Connection Error',
          bg: 'bg-red-900/30',
          border: 'border-red-700',
        };
      default:
        return {
          icon: <WifiOff size={16} className="text-dark-400" />,
          text: 'Unknown',
          bg: 'bg-dark-800',
          border: 'border-dark-700',
        };
    }
  };

  const display = getStatusDisplay();

  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded border ${display.bg} ${display.border}`}>
      {display.icon}
      <span className="text-sm font-medium text-dark-200">{display.text}</span>
    </div>
  );
};
