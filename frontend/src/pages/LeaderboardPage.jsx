/**
 * Leaderboard Page
 * Display overall player leaderboard
 */

import React, { useState, useEffect } from 'react';
import { Loader, AlertCircle } from 'lucide-react';
import { predictionAPI } from '../services/predictionService';
import { LeaderboardTable } from '../components/predictions/LeaderboardTable';
import { useAuth } from '../hooks/useAuth';

export const LeaderboardPage = () => {
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(50);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        setLoading(true);
        const result = await predictionAPI.getOverallLeaderboard(limit, page * limit);
        setLeaderboard(result);
        setError(null);
      } catch (err) {
        setError('Failed to load leaderboard');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, [page, limit]);

  if (loading) {
    return (
      <div className="bg-dark-900 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader className="inline-block w-12 h-12 text-cricket-blue animate-spin mb-4" />
          <p className="text-dark-300">Loading leaderboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-dark-900 min-h-screen flex items-center justify-center">
        <div className="bg-dark-800 border border-dark-700 rounded-lg p-8 max-w-md">
          <AlertCircle className="text-cricket-red mb-4" size={32} />
          <h2 className="text-xl font-bold text-dark-100 mb-2">Error</h2>
          <p className="text-dark-400">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-dark-900 min-h-screen py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-dark-100 mb-2">Overall Leaderboard</h1>
          <p className="text-dark-400">
            {leaderboard?.total || 0} players across all matches
          </p>
        </div>

        {/* Leaderboard Table */}
        <div className="bg-dark-800 border border-dark-700 rounded-lg overflow-hidden">
          {leaderboard && leaderboard.leaderboard && leaderboard.leaderboard.length > 0 ? (
            <LeaderboardTable
              leaderboard={leaderboard.leaderboard}
              currentUserId={user?.id}
            />
          ) : (
            <div className="p-8 text-center">
              <p className="text-dark-400">No leaderboard data available</p>
            </div>
          )}
        </div>

        {/* Pagination */}
        {leaderboard && leaderboard.total > limit && (
          <div className="flex items-center justify-center gap-4 mt-8">
            <button
              onClick={() => setPage(Math.max(0, page - 1))}
              disabled={page === 0}
              className="px-4 py-2 rounded bg-cricket-blue text-dark-900 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-cricket-blue hover:bg-opacity-90"
            >
              Previous
            </button>
            <span className="text-dark-300 text-sm">
              Page {page + 1} of {Math.ceil(leaderboard.total / limit)}
            </span>
            <button
              onClick={() => setPage(page + 1)}
              disabled={(page + 1) * limit >= leaderboard.total}
              className="px-4 py-2 rounded bg-cricket-blue text-dark-900 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-cricket-blue hover:bg-opacity-90"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
