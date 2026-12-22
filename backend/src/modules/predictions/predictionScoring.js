/**
 * Prediction Scoring Engine
 * Calculates actual runs and determines points for predictions
 */

export class PredictionScoring {
  /**
   * Prediction buckets
   */
  static BUCKETS = {
    BUCKET_0_5: '0-5',
    BUCKET_6_10: '6-10',
    BUCKET_11_PLUS: '11+',
  };

  /**
   * Determine which bucket a run count falls into
   */
  static determineBucket(runs) {
    if (runs >= 0 && runs <= 5) {
      return this.BUCKETS.BUCKET_0_5;
    }
    if (runs >= 6 && runs <= 10) {
      return this.BUCKETS.BUCKET_6_10;
    }
    if (runs >= 11) {
      return this.BUCKETS.BUCKET_11_PLUS;
    }
    throw new Error(`Invalid runs: ${runs}`);
  }

  /**
   * Check if two buckets are adjacent
   */
  static areAdjacent(bucket1, bucket2) {
    if (bucket1 === bucket2) {
      return false;
    }
    // 0-5 and 6-10 are adjacent
    if ((bucket1 === this.BUCKETS.BUCKET_0_5 && bucket2 === this.BUCKETS.BUCKET_6_10) ||
        (bucket1 === this.BUCKETS.BUCKET_6_10 && bucket2 === this.BUCKETS.BUCKET_0_5)) {
      return true;
    }
    // 6-10 and 11+ are adjacent
    if ((bucket1 === this.BUCKETS.BUCKET_6_10 && bucket2 === this.BUCKETS.BUCKET_11_PLUS) ||
        (bucket1 === this.BUCKETS.BUCKET_11_PLUS && bucket2 === this.BUCKETS.BUCKET_6_10)) {
      return true;
    }
    // 0-5 and 11+ are NOT adjacent
    return false;
  }

  /**
   * Calculate points for a prediction
   */
  static calculatePoints(predictedBucket, actualBucket) {
    if (predictedBucket === actualBucket) {
      return 10; // Exact match
    }
    if (this.areAdjacent(predictedBucket, actualBucket)) {
      return 3; // Adjacent bucket
    }
    return 0; // Incorrect
  }

  /**
   * Validate a bucket string
   */
  static isValidBucket(bucket) {
    return Object.values(this.BUCKETS).includes(bucket);
  }

  /**
   * Get all valid buckets
   */
  static getAllBuckets() {
    return Object.values(this.BUCKETS);
  }
}
