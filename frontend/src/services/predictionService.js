/**
 * Prediction Service
 * API client for prediction endpoints
 */

import api from './api.js';

export const predictionAPI = {
  /**
   * Submit a prediction for an over
   */
  async submitPrediction(matchId, innings, over, bucket) {
    const response = await api.post(`/matches/${matchId}/predictions`, {
      innings,
      over,
      bucket,
    });
    return response.data.data;
  },

  /**
   * Get user's prediction for an over
   */
  async getUserPrediction(matchId, innings, over) {
    const response = await api.get(`/matches/${matchId}/predictions/me`, {
      params: { innings, over },
    });
    return response.data.data;
  },

  /**
   * Get user's prediction history for a match
   */
  async getPredictionHistory(matchId) {
    const response = await api.get(`/matches/${matchId}/predictions/history`);
    return response.data.data;
  },

  /**
   * Get prediction statistics for an over
   */
  async getPredictionStats(matchId, innings, over) {
    const response = await api.get(`/matches/${matchId}/predictions/stats`, {
      params: { innings, over },
    });
    return response.data.data;
  },

  /**
   * Get match leaderboard
   */
  async getMatchLeaderboard(matchId, limit = 50, offset = 0) {
    const response = await api.get(`/matches/${matchId}/leaderboard`, {
      params: { limit, offset },
    });
    return response.data.data;
  },

  /**
   * Get overall leaderboard
   */
  async getOverallLeaderboard(limit = 50, offset = 0) {
    const response = await api.get('/leaderboard', {
      params: { limit, offset },
    });
    return response.data.data;
  },
};
