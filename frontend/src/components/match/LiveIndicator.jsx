import React from 'react';

export const LiveIndicator = ({ isLive = true }) => {
  if (!isLive) return null;

  return (
    <div className="flex items-center gap-1.5">
      <div className="w-2 h-2 bg-cricket-red rounded-full animate-pulse"></div>
      <span className="text-xs font-bold text-cricket-red uppercase tracking-wide">Live</span>
    </div>
  );
};
