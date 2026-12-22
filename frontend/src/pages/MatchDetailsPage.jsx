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

export const MatchDetailsPage = () => {
  const { id } = useParams();
  const [match, setMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastSeq, setLastSeq] = useState(0);
  const [connectionState, setConnectionState] = useState('disconnected');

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

  // Set up WebSocket connection
  useEffect(() => {
    if (!id) return;

    const handleBall = (message) => {
      setBalls((prev) => {
        // Avoid duplicates using seq
        const exists = prev.some((b) => b.seq === message.seq);
        if (exists) {
          return prev;
        }
        return [...prev, message.data];
      });
      setLastSeq(message.seq);

      // Refresh match data to get updated score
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

    // Connect to WebSocket
    websocketService.connect(id, lastSeq);

    setConnectionState(websocketService.getConnectionState());

    // Cleanup on unmount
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

  return (
    <div className="bg-dark-900 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header with connection status */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex-1">{match && <MatchHeader match={match} />}</div>
          <div className="flex items-center gap-4">
            {isLive && <LiveIndicator isLive={true} />}
            <ConnectionStatus />
          </div>
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left Column - Scoreboard */}
          <div className="lg:col-span-2">
            {match && <LiveScoreboard match={match} currentScore={currentScore} />}

            {/* Recent Deliveries */}
            <RecentBalls balls={balls} />
          </div>

          {/* Right Column - Summary */}
          <div>
            {match && <InningsSummary innings={match.innings} />}

            {/* Live Update Info */}
            <div className="bg-dark-800 border border-dark-700 rounded-lg p-4 mt-6">
              <div className="flex items-center gap-2">
                {connectionState === 'connected' ? (
                  <>
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-dark-300 text-sm">Real-time WebSocket updates</span>
                  </>
                ) : connectionState === 'reconnecting' ? (
                  <>
                    <div className="w-2 h-2 bg-yellow-500 rounded-full animate-spin"></div>
                    <span className="text-dark-300 text-sm">Reconnecting...</span>
                  </>
                ) : (
                  <>
                    <div className="w-2 h-2 bg-dark-500 rounded-full"></div>
                    <span className="text-dark-400 text-sm">Connection offline</span>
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
