/**
 * Prediction Stats
 * Displays aggregated prediction statistics
 */

import React from 'react';
import { BarChart3 } from 'lucide-react';

export const PredictionStats = ({ stats, actualBucket = null }) => {
  if (!stats) {
    return null;
  }

  const { totalPredictions, bucketsDistribution = {}, status = {} } = stats;

  const getPredictionPercentage = (bucket) => {
    if (totalPredictions === 0) return 0;
    return Math.round((bucketsDistribution[bucket] / totalPredictions) * 100);
  };

  return (
    <div className="bg-dark-800 border border-dark-700 rounded-lg p-6">
      <div className="flex items-center gap-2 mb-4">
        <BarChart3 className="text-cricket-blue" size={20} />
        <h3 className="text-dark-100 font-semibold">Prediction Overview</h3>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-dark-900 rounded p-4">
          <p className="text-dark-400 text-xs">Total Predictions</p>
          <p className="text-dark-100 font-bold text-2xl">{totalPredictions}</p>
        </div>
        <div className="bg-dark-900 rounded p-4">
          <p className="text-dark-400 text-xs">Status: Settled</p>
          <p className="text-cricket-green font-bold text-2xl">{status.SETTLED || 0}</p>
        </div>
      </div>

      <div className="space-y-3">
        <p className="text-dark-400 text-xs font-semibold uppercase">Distribution</p>
        {['0-5', '6-10', '11+'].map((bucket) => (
          <div key={bucket}>
            <div className="flex justify-between items-center mb-1">
              <span className="text-dark-300 text-sm">{bucket} runs</span>
              <span className="text-dark-400 text-xs">
                {bucketsDistribution[bucket] || 0} ({getPredictionPercentage(bucket)}%)
              </span>
            </div>
            <div className="w-full bg-dark-700 rounded-full h-2">
              <div
                className={`h-full rounded-full transition-all ${
                  actualBucket === bucket ? 'bg-cricket-green' : 'bg-cricket-blue'
                }`}
                style={{ width: `${getPredictionPercentage(bucket)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {actualBucket && (
        <div className="mt-6 p-4 bg-cricket-green bg-opacity-10 border border-cricket-green rounded">
          <p className="text-dark-400 text-xs mb-1">Actual Result</p>
          <p className="text-cricket-green font-bold">{actualBucket} runs</p>
        </div>
      )}
    </div>
  );
};
