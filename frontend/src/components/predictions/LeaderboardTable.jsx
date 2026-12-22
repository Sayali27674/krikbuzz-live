/**
 * Leaderboard Table
 * Displays ranked predictions leaderboard
 */

import React from 'react';
import { Trophy, Award, TrendingUp } from 'lucide-react';

export const LeaderboardTable = ({ leaderboard, currentUserId = null }) => {
  if (!leaderboard || leaderboard.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-dark-400 text-sm">No leaderboard data available</p>
      </div>
    );
  }

  const getMedalIcon = (rank) => {
    if (rank === 1) return <Trophy className="text-yellow-500" size={20} />;
    if (rank === 2) return <Trophy className="text-gray-400" size={20} />;
    if (rank === 3) return <Trophy className="text-orange-600" size={20} />;
    return null;
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-dark-700">
            <th className="px-4 py-3 text-left text-dark-400 font-semibold">Rank</th>
            <th className="px-4 py-3 text-left text-dark-400 font-semibold">Player</th>
            <th className="px-4 py-3 text-right text-dark-400 font-semibold">Points</th>
            <th className="px-4 py-3 text-right text-dark-400 font-semibold">Correct</th>
            <th className="px-4 py-3 text-right text-dark-400 font-semibold">Adjacent</th>
          </tr>
        </thead>
        <tbody>
          {leaderboard.map((entry) => {
            const isCurrentUser = currentUserId && entry.userId === currentUserId;
            return (
              <tr
                key={entry.userId}
                className={`border-b border-dark-700 ${
                  isCurrentUser ? 'bg-cricket-blue bg-opacity-10' : 'hover:bg-dark-700 hover:bg-opacity-50'
                }`}
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    {getMedalIcon(entry.rank)}
                    <span className="font-semibold text-dark-100">{entry.rank}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div>
                    <p className="text-dark-100 font-semibold">{entry.name}</p>
                    {isCurrentUser && (
                      <p className="text-cricket-blue text-xs">You</p>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <span className="text-cricket-green font-bold">{entry.totalPoints}</span>
                </td>
                <td className="px-4 py-3 text-right">
                  <span className="text-cricket-blue">{entry.correctPredictions}</span>
                </td>
                <td className="px-4 py-3 text-right">
                  <span className="text-cricket-orange">{entry.adjacentPredictions}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
