import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Loader, AlertCircle } from 'lucide-react';
import api from '../services/api';
import websocketService from '../services/websocketService';
import { LiveScoreboard } from '../components/match/LiveScoreboard';
import { MatchHeader } from '../components/match/MatchHeader';
import { RecentBalls } from '../components/match/RecentBalls';
import { InningsSummary } from '../components/match/InningsSummary';
import { ConnectionStatus } from '../components/match/ConnectionStatus';
import { LiveIndicator } from '../components/match/LiveIndicator';
import { ChatPanel } from '../components/chat/ChatPanel';
import { PredictionPanel } from '../components/predictions/PredictionPanel';
import { LeaderboardTable } from '../components/predictions/LeaderboardTable';
import { PredictionStats } from '../components/predictions/PredictionStats';
import { usePredictions } from '../hooks/usePredictions';
import { useAuth } from '../hooks/useAuth';

export const MatchDetailsPage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [match, setMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastSeq, setLastSeq] = useState(0);
  const [connectionState, setConnectionState] = useState('disconnected');
  const [leaderboard, setLeaderboard] = useState(null);
  const [predictionStats, setPredictionStats] = useState(null);

  const { getMatchLeaderboard } = usePredictions(id);

  // Fetch initial match details
  useEffect(() => {
    const fetchMatchDetails = async () => {
      try {
        setLoading(true);
        const response = await api.get(`/matches/${id}`);
        setMatch(response.data.data);
        setError(null);
      } catch (err) {
        setError('Failed to load match details');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchMatchDetails();
  }, [id]);

  // Fetch initial balls
  useEffect(() => {
    const fetchInitialBalls = async () => {
      try {
        const response = await api.get(`/matches/${id}/balls?since=0`);
        const newBalls = response.data.data.balls;
        setBalls(newBalls);
        if (newBalls.length > 0) {
          setLastSeq(newBalls[newBalls.length - 1].seq);
        }
      } catch (err) {
        console.error('Failed to fetch initial balls:', err);
      }
    };

    fetchInitialBalls();
  }, [id]);

  // Fetch leaderboard
  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const result = await getMatchLeaderboard(10, 0);
        setLeaderboard(result);
      } catch (err) {
        console.error('Failed to load leaderboard:', err);
      }
    };

    if (id) {
      fetchLeaderboard();
      const interval = setInterval(fetchLeaderboard, 10000); // Refresh every 10 seconds
      return () => clearInterval(interval);
    }
  }, [id, getMatchLeaderboard]);

  // Set up WebSocket connection
  useEffect(() => {
    if (!id) return;

    const handleBall = (message) => {
      setBalls((prev) => {
        const exists = prev.some((b) => b.seq === message.seq);
        if (exists) {
          return prev;
        }
        return [...prev, message.data];
      });
      setLastSeq(message.seq);

      // Refresh match data
      api
        .get(`/matches/${id}`)
        .then((res) => setMatch(res.data.data))
        .catch((err) => console.error('Failed to refresh match:', err));
    };

    const handleStateChange = (data) => {
      setConnectionState(data.state);
    };

    const handleError = (err) => {
      console.error('WebSocket error:', err);
    };

    websocketService.on('ball', handleBall);
    websocketService.on('state_changed', handleStateChange);
    websocketService.on('error', handleError);

    websocketService.connect(id, lastSeq);

    setConnectionState(websocketService.getConnectionState());

    return () => {
      websocketService.disconnect();
    };
  }, [id, lastSeq]);

  if (loading && !match) {
    return (
      <div className="bg-dark-900 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader className="inline-block w-12 h-12 text-cricket-blue animate-spin mb-4" />
          <p className="text-dark-300">Loading match details...</p>
        </div>
      </div>
    );
  }

  if (error && !match) {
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

  const currentScore = match?.currentScore;
  const isLive = connectionState === 'connected' && match?.status === 'LIVE';
  const legalBalls = match?.innings[match.currentInnings - 1]?.overs ? 
    Math.floor(parseFloat(match.innings[match.currentInnings - 1].overs) * 10) + 
    Math.round((parseFloat(match.innings[match.currentInnings - 1].overs) % 1) * 10) : 0;

  return (
    <div className="bg-dark-900 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex-1">{match && <MatchHeader match={match} />}</div>
          <div className="flex items-center gap-4">
            {isLive && <LiveIndicator isLive={true} />}
            <ConnectionStatus />
          </div>
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-5 gap-6">
          {/* Left Column - Scoreboard and Deliveries */}
          <div className="lg:col-span-2">
            {match && <LiveScoreboard match={match} currentScore={currentScore} />}
            <RecentBalls balls={balls} />
          </div>

          {/* Middle Column - Innings, Predictions, and Chat */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            {match && <InningsSummary innings={match.innings} />}

            {/* Prediction Panel */}
            {user && match && (
              <div>
                <PredictionPanel
                  matchId={id}
                  inningsNumber={match.currentInnings}
                  currentOvers={legalBalls}
                  isLocked={connectionState !== 'connected' || match.status !== 'LIVE'}
                />
              </div>
            )}

            {/* Chat Panel */}
            <div className="flex-1 min-h-96">
              <ChatPanel matchId={id} />
            </div>
          </div>

          {/* Right Column - Leaderboard */}
          <div className="lg:col-span-1">
            <div className="bg-dark-800 border border-dark-700 rounded-lg p-6">
              <h3 className="text-dark-100 font-semibold mb-4">Leaderboard</h3>
              {leaderboard ? (
                <LeaderboardTable
                  leaderboard={leaderboard.leaderboard}
                  currentUserId={user?.id}
                />
              ) : (
                <p className="text-dark-400 text-sm">Loading leaderboard...</p>
              )}
            </div>

            {/* Connection Status */}
            <div className="bg-dark-800 border border-dark-700 rounded-lg p-4 mt-6">
              <div className="flex items-center gap-2">
                {connectionState === 'connected' ? (
                  <>
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-dark-300 text-sm">Live updates</span>
                  </>
                ) : connectionState === 'reconnecting' ? (
                  <>
                    <div className="w-2 h-2 bg-yellow-500 rounded-full animate-spin"></div>
                    <span className="text-dark-300 text-sm">Reconnecting...</span>
                  </>
                ) : (
                  <>
                    <div className="w-2 h-2 bg-dark-500 rounded-full"></div>
                    <span className="text-dark-400 text-sm">Offline</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Error Banner */}
        {error && match && (
          <div className="bg-yellow-900 border border-yellow-700 rounded-lg p-4 mt-6">
            <p className="text-yellow-100 text-sm">{error}</p>
          </div>
        )}
      </div>
    </div>
  );
};
