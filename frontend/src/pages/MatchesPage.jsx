import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Play, Loader, AlertCircle } from 'lucide-react';
import api from '../services/api';

export const MatchesPage = () => {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [rateLimitError, setRateLimitError] = useState(null);

  useEffect(() => {
    const fetchMatches = async () => {
      try {
        setLoading(true);
        setError(null);
        setRateLimitError(null);
        
        const response = await api.get('/matches');
        setMatches(response.data.data);
      } catch (err) {
        if (err.response?.status === 429) {
          // Handle rate limit separately
          const retryAfter = err.response?.headers?.['retry-after'] || '60';
          setRateLimitError(`Too many requests. Please try again in ${retryAfter} seconds.`);
        } else if (err.response?.status) {
          setError(`Error loading matches: ${err.response.status} ${err.response.statusText}`);
        } else {
          setError('Failed to load matches');
        }
        console.error('Error fetching matches:', err);
      } finally {
        setLoading(false);
      }
    };

    // Fetch matches only on component mount
    fetchMatches();

    // Do NOT poll by default - use WebSocket updates (Phase 3)
    // If polling is essential, use a much longer interval (e.g., 30 seconds)
    // and only for non-realtime data
  }, []);

  const initializeDemo = async () => {
    try {
      setError(null);
      setRateLimitError(null);
      
      await api.post('/matches/demo/initialize');
      
      // Refresh matches list after demo creation
      const response = await api.get('/matches');
      setMatches(response.data.data);
    } catch (err) {
      if (err.response?.status === 429) {
        const retryAfter = err.response?.headers?.['retry-after'] || '60';
        setRateLimitError(`Too many requests. Please try again in ${retryAfter} seconds.`);
      } else {
        setError('Failed to initialize demo match');
      }
      console.error('Error initializing demo:', err);
    }
  };

  if (loading && matches.length === 0) {
    return (
      <div className="bg-dark-900 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader className="inline-block w-12 h-12 text-cricket-blue animate-spin mb-4" />
          <p className="text-dark-300">Loading matches...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-dark-900 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-dark-100 mb-4">Live Matches</h1>
          <button
            onClick={initializeDemo}
            className="inline-flex items-center gap-2 px-6 py-3 bg-cricket-blue text-white rounded-lg hover:bg-blue-600 transition font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={loading}
          >
            <Play size={20} />
            Initialize Demo Match
          </button>
        </div>

        {/* Rate Limit Error Message */}
        {rateLimitError && (
          <div className="bg-yellow-900 border border-yellow-700 rounded-lg p-4 mb-6 flex items-center gap-3">
            <AlertCircle className="text-yellow-500 flex-shrink-0" size={20} />
            <div>
              <p className="font-semibold text-yellow-100">Rate Limited</p>
              <p className="text-yellow-200 text-sm">{rateLimitError}</p>
            </div>
          </div>
        )}

        {/* General Error Message */}
        {error && (
          <div className="bg-red-900 border border-red-700 rounded-lg p-4 mb-6 flex items-center gap-3">
            <AlertCircle className="text-red-500 flex-shrink-0" size={20} />
            <p className="text-red-100">{error}</p>
          </div>
        )}

        {/* Matches Grid */}
        {matches.length === 0 ? (
          <div className="bg-dark-800 border border-dark-700 rounded-lg p-12 text-center">
            <h2 className="text-2xl font-bold text-dark-100 mb-3">No matches available</h2>
            <p className="text-dark-400 mb-6">Initialize the demo match to get started</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {matches.map((match) => (
              <Link
                key={match.id}
                to={`/matches/${match.id}`}
                className="bg-dark-800 border border-dark-700 rounded-lg p-6 hover:border-cricket-blue transition transform hover:scale-105"
              >
                {/* Match Header */}
                <div className="mb-4">
                  <h3 className="text-lg font-bold text-dark-100 mb-1">{match.title}</h3>
                  <p className="text-dark-400 text-sm">{match.venue}</p>
                </div>

                {/* Teams */}
                <div className="mb-4 p-3 bg-dark-900 rounded-lg">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-semibold text-dark-200">{match.teamA}</span>
                    <span className="text-cricket-green font-bold">
                      {match.currentScore?.runs || '-'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-dark-200">{match.teamB}</span>
                    <span className="text-dark-400">-</span>
                  </div>
                </div>

                {/* Score Details */}
                <div className="flex justify-between items-center text-sm mb-4">
                  <div>
                    <p className="text-dark-400">Overs</p>
                    <p className="text-dark-100 font-semibold">{match.currentScore?.overs || '-'}</p>
                  </div>
                  <div>
                    <p className="text-dark-400">Wickets</p>
                    <p className="text-dark-100 font-semibold">{match.currentScore?.wickets || '-'}</p>
                  </div>
                </div>

                {/* Status */}
                <div className="flex items-center justify-between">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      match.status === 'LIVE'
                        ? 'bg-cricket-red bg-opacity-20 text-cricket-red'
                        : 'bg-dark-700 text-dark-300'
                    }`}
                  >
                    {match.status === 'LIVE' ? '🔴 LIVE' : match.status}
                  </span>
                  <span className="text-cricket-blue font-semibold text-sm">View →</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
