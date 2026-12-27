import React from 'react';
import { Zap, Flame, TrendingUp } from 'lucide-react';

export const LiveScoreboard = ({ match, currentScore }) => {
  if (!match) {
    return (
      <div className="bg-dark-800 border border-dark-700 rounded-lg p-8 text-center">
        <p className="text-dark-300">Loading match data...</p>
      </div>
    );
  }

  const getRateColor = (runRate) => {
    if (runRate > 10) return 'text-cricket-orange';
    if (runRate > 7) return 'text-cricket-green';
    return 'text-cricket-blue';
  };

  return (
    <div className="bg-dark-800 border border-dark-700 rounded-lg p-6 mb-6">
      {/* Header */}
      <div className="flex justify-between items-start mb-6 pb-6 border-b border-dark-700">
        <div>
          <h2 className="text-3xl font-bold text-dark-100 mb-2">{match.title}</h2>
          <div className="flex gap-4">
            <span className="text-dark-400">{match.venue}</span>
            <span className="text-dark-400">•</span>
            <span className="text-dark-400">{match.matchType}</span>
            <span className="text-dark-400">•</span>
            <span className={`font-semibold ${match.status === 'LIVE' ? 'text-cricket-red animate-pulse' : 'text-dark-400'}`}>
              {match.status.toUpperCase()}
            </span>
          </div>
        </div>
      </div>

      {/* Teams and Current Score */}
      {currentScore && (
        <div className="grid md:grid-cols-2 gap-6">
          {/* Batting Team */}
          <div className="bg-dark-900 rounded-lg p-4 border border-dark-700">
            <h3 className="text-dark-300 text-sm font-semibold mb-4">BATTING</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-baseline">
                <span className="text-2xl font-bold text-cricket-green">{currentScore.runs}</span>
                <span className="text-dark-400">Runs</span>
              </div>
              <div className="flex justify-between items-baseline">
                <span className="text-2xl font-bold text-cricket-orange">
                  {typeof currentScore.overs === 'string' ? currentScore.overs : '0.0'}
                </span>
                <span className="text-dark-400">Overs</span>
              </div>
              <div className="flex justify-between items-baseline">
                <span className="text-2xl font-bold text-cricket-blue">{currentScore.wickets}/10</span>
                <span className="text-dark-400">Wickets</span>
              </div>
            </div>
          </div>

          {/* Match Stats */}
          <div className="bg-dark-900 rounded-lg p-4 border border-dark-700">
            <h3 className="text-dark-300 text-sm font-semibold mb-4">STATISTICS</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TrendingUp size={16} className="text-cricket-green" />
                  <span className="text-dark-300">Run Rate</span>
                </div>
                <span className={`text-xl font-bold ${getRateColor(currentScore.runRate || 0)}`}>
                  {typeof currentScore.runRate === 'number' && currentScore.runRate >= 0
                    ? currentScore.runRate.toFixed(2)
                    : '0.00'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Flame size={16} className="text-cricket-red" />
                  <span className="text-dark-300">Boundaries</span>
                </div>
                <span className="text-xl font-bold text-dark-100">-</span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Zap size={16} className="text-cricket-orange" />
                  <span className="text-dark-300">Dot %</span>
                </div>
                <span className="text-xl font-bold text-dark-100">-</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
