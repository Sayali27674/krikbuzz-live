/**
 * usePredictions Hook
 * Custom hook for prediction management in React components
 */

import { useState, useCallback } from 'react';
import { predictionAPI } from '../services/predictionService.js';

export const usePredictions = (matchId) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [predictions, setPredictions] = useState({});
  const [leaderboard, setLeaderboard] = useState(null);

  const submitPrediction = useCallback(
    async (innings, over, bucket) => {
      setLoading(true);
      setError(null);
      try {
        const result = await predictionAPI.submitPrediction(matchId, innings, over, bucket);
        setPredictions((prev) => ({
          ...prev,
          [`${innings}-${over}`]: result,
        }));
        return result;
      } catch (err) {
        const message = err.response?.data?.error?.message || err.response?.data?.message || 'Failed to submit prediction';
        setError(message);
        throw err;  // Throw the error object, not setError result
      } finally {
        setLoading(false);
      }
    },
    [matchId]
  );

  const getPrediction = useCallback(
    async (innings, over) => {
      try {
        const result = await predictionAPI.getUserPrediction(matchId, innings, over);
        if (result) {
          setPredictions((prev) => ({
            ...prev,
            [`${innings}-${over}`]: result,
          }));
        }
        return result;
      } catch (err) {
        console.error('Failed to get prediction:', err);
        return null;
      }
    },
    [matchId]
  );

  const getHistory = useCallback(async () => {
    try {
      const result = await predictionAPI.getPredictionHistory(matchId);
      return result;
    } catch (err) {
      console.error('Failed to get prediction history:', err);
      return [];
    }
  }, [matchId]);

  const getMatchLeaderboard = useCallback(
    async (limit = 50, offset = 0) => {
      setLoading(true);
      setError(null);
      try {
        const result = await predictionAPI.getMatchLeaderboard(matchId, limit, offset);
        setLeaderboard(result);
        return result;
      } catch (err) {
        const message = err.response?.data?.error?.message || err.response?.data?.message || 'Failed to load leaderboard';
        setError(message);
        return null;  // Return null instead of throwing
      } finally {
        setLoading(false);
      }
    },
    [matchId]
  );

  return {
    loading,
    error,
    predictions,
    leaderboard,
    submitPrediction,
    getPrediction,
    getHistory,
    getMatchLeaderboard,
  };
};
