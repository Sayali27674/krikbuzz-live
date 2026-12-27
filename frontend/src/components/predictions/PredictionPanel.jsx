/**
 * Prediction Panel
 * Allows users to submit predictions for the next over
 */

import React, { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle, Loader } from 'lucide-react';
import { usePredictions } from '../../hooks/usePredictions.js';

const BUCKETS = [
  { id: '0-5', label: '0-5 runs', description: 'Conservative' },
  { id: '6-10', label: '6-10 runs', description: 'Moderate' },
  { id: '11+', label: '11+ runs', description: 'Aggressive' },
];

export const PredictionPanel = ({ matchId, inningsNumber, currentOvers, isLocked }) => {
  const { submitPrediction, loading, error } = usePredictions(matchId);
  const [selectedBucket, setSelectedBucket] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [submittedBucket, setSubmittedBucket] = useState(null);
  const [displayError, setDisplayError] = useState(null);
  const [overLocked, setOverLocked] = useState(false);

  if (!matchId) {
    return (
      <div className="bg-dark-800 border border-dark-700 rounded-lg p-6 text-center">
        <AlertCircle className="text-cricket-red mx-auto mb-2" size={24} />
        <p className="text-dark-300 text-sm">Invalid match ID</p>
      </div>
    );
  }

  const nextOverNumber = Math.floor(currentOvers / 6);

  // Reset when over changes
  useEffect(() => {
    setSelectedBucket(null);
    setSubmitted(false);
    setSubmittedBucket(null);
    setDisplayError(null);
    setOverLocked(false);
  }, [nextOverNumber]);

  // Update display error based on hook error (409 = over locked)
  useEffect(() => {
    if (error) {
      // Check if error is 409 (Over has already started)
      if (error.includes('already started') || error.includes('409') || error.includes('locked')) {
        setOverLocked(true);
        setDisplayError('This over has already started. Predictions are locked.');
      } else {
        setDisplayError(error);
      }
    } else {
      setDisplayError(null);
      setOverLocked(false);
    }
  }, [error]);

  const handleSubmit = async () => {
    if (!selectedBucket) {
      setDisplayError('Please select a prediction');
      return;
    }

    try {
      setDisplayError(null);
      await submitPrediction(inningsNumber, nextOverNumber, selectedBucket);
      setSubmitted(true);
      setSubmittedBucket(selectedBucket);
    } catch (err) {
      // Error is already handled in hook and reflected in `error` state
      // which will update displayError via useEffect above
      console.error('Error submitting prediction:', err);
    }
  };

  if ((isLocked || overLocked) && !submitted) {
    return (
      <div className="bg-dark-800 border border-dark-700 rounded-lg p-6 text-center">
        <AlertCircle className="text-cricket-red mx-auto mb-2" size={24} />
        <p className="text-dark-300 text-sm">This over has already started. Predictions are locked.</p>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="bg-dark-800 border border-cricket-green border-opacity-50 rounded-lg p-6">
        <div className="flex items-center gap-3 mb-4">
          <CheckCircle className="text-cricket-green" size={24} />
          <div>
            <h4 className="text-dark-100 font-semibold">Prediction Submitted</h4>
            <p className="text-dark-400 text-sm">Over {nextOverNumber}</p>
          </div>
        </div>
        <div className="bg-dark-900 rounded p-4 border border-dark-700">
          <p className="text-dark-400 text-sm mb-2">Your prediction:</p>
          <p className="text-cricket-green font-bold text-lg">
            {BUCKETS.find((b) => b.id === submittedBucket)?.label}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-dark-800 border border-dark-700 rounded-lg p-6">
      <div className="mb-6">
        <h3 className="text-dark-100 font-semibold mb-2">Over {nextOverNumber} Prediction</h3>
        <p className="text-dark-400 text-sm">Select the runs you predict in this over</p>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-6">
        {BUCKETS.map((bucket) => (
          <button
            key={bucket.id}
            onClick={() => setSelectedBucket(bucket.id)}
            disabled={loading || overLocked}
            className={`p-4 rounded-lg border-2 transition-all ${
              selectedBucket === bucket.id
                ? 'border-cricket-blue bg-cricket-blue bg-opacity-20'
                : 'border-dark-700 bg-dark-700 hover:border-cricket-blue'
            } ${loading || overLocked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <div className="text-center">
              <p className="font-semibold text-dark-100">{bucket.label}</p>
              <p className="text-xs text-dark-400 mt-1">{bucket.description}</p>
            </div>
          </button>
        ))}
      </div>

      {displayError && (
        <div className="bg-cricket-red bg-opacity-20 border border-cricket-red rounded p-3 mb-4">
          <p className="text-cricket-red text-sm flex items-center gap-2">
            <AlertCircle size={16} />
            {displayError}
          </p>
        </div>
      )}

      <button
        onClick={handleSubmit}
        disabled={!selectedBucket || loading || overLocked}
        className={`w-full py-3 rounded-lg font-semibold transition-all ${
          selectedBucket && !loading && !overLocked
            ? 'bg-cricket-blue text-dark-900 hover:bg-cricket-blue hover:bg-opacity-90 cursor-pointer'
            : 'bg-dark-700 text-dark-400 cursor-not-allowed opacity-50'
        }`}
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <Loader size={16} className="animate-spin" />
            Submitting...
          </span>
        ) : (
          'Submit Prediction'
        )}
      </button>
    </div>
  );
};
