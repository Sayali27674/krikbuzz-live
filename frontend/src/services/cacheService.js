/**
 * Cache Service
 * Manages offline caching of match data for PWA
 */

const CACHE_VERSION = 'krikbuzz-v1';
const MATCH_CACHE = `${CACHE_VERSION}-matches`;
const SCORECARD_CACHE = `${CACHE_VERSION}-scorecard`;
const BALLS_CACHE = `${CACHE_VERSION}-balls`;
const COMMENTARY_CACHE = `${CACHE_VERSION}-commentary`;

class CacheService {
  /**
   * Cache match information
   */
  async cacheMatch(matchId, matchData) {
    try {
      const cache = await caches.open(MATCH_CACHE);
      const response = new Response(JSON.stringify(matchData), {
        headers: {
          'Content-Type': 'application/json',
          'X-Cached-At': new Date().toISOString(),
        },
      });
      await cache.put(`/match-${matchId}`, response);
    } catch (error) {
      console.warn('Failed to cache match:', error);
    }
  }

  /**
   * Get cached match data
   */
  async getCachedMatch(matchId) {
    try {
      const cache = await caches.open(MATCH_CACHE);
      const response = await cache.match(`/match-${matchId}`);
      if (response) {
        const data = await response.json();
        return {
          data,
          cachedAt: response.headers.get('X-Cached-At'),
        };
      }
      return null;
    } catch (error) {
      console.warn('Failed to retrieve cached match:', error);
      return null;
    }
  }

  /**
   * Cache scorecard data
   */
  async cacheScorecard(matchId, scorecardData) {
    try {
      const cache = await caches.open(SCORECARD_CACHE);
      const response = new Response(JSON.stringify(scorecardData), {
        headers: {
          'Content-Type': 'application/json',
          'X-Cached-At': new Date().toISOString(),
        },
      });
      await cache.put(`/scorecard-${matchId}`, response);
    } catch (error) {
      console.warn('Failed to cache scorecard:', error);
    }
  }

  /**
   * Get cached scorecard
   */
  async getCachedScorecard(matchId) {
    try {
      const cache = await caches.open(SCORECARD_CACHE);
      const response = await cache.match(`/scorecard-${matchId}`);
      if (response) {
        const data = await response.json();
        return {
          data,
          cachedAt: response.headers.get('X-Cached-At'),
        };
      }
      return null;
    } catch (error) {
      console.warn('Failed to retrieve cached scorecard:', error);
      return null;
    }
  }

  /**
   * Cache ball history
   */
  async cacheBalls(matchId, balls) {
    try {
      const cache = await caches.open(BALLS_CACHE);
      const response = new Response(JSON.stringify(balls), {
        headers: {
          'Content-Type': 'application/json',
          'X-Cached-At': new Date().toISOString(),
        },
      });
      await cache.put(`/balls-${matchId}`, response);
    } catch (error) {
      console.warn('Failed to cache balls:', error);
    }
  }

  /**
   * Get cached balls
   */
  async getCachedBalls(matchId) {
    try {
      const cache = await caches.open(BALLS_CACHE);
      const response = await cache.match(`/balls-${matchId}`);
      if (response) {
        const data = await response.json();
        return {
          data,
          cachedAt: response.headers.get('X-Cached-At'),
        };
      }
      return null;
    } catch (error) {
      console.warn('Failed to retrieve cached balls:', error);
      return null;
    }
  }

  /**
   * Cache commentary
   */
  async cacheCommentary(matchId, commentary) {
    try {
      const cache = await caches.open(COMMENTARY_CACHE);
      const response = new Response(JSON.stringify(commentary), {
        headers: {
          'Content-Type': 'application/json',
          'X-Cached-At': new Date().toISOString(),
        },
      });
      await cache.put(`/commentary-${matchId}`, response);
    } catch (error) {
      console.warn('Failed to cache commentary:', error);
    }
  }

  /**
   * Get cached commentary
   */
  async getCachedCommentary(matchId) {
    try {
      const cache = await caches.open(COMMENTARY_CACHE);
      const response = await cache.match(`/commentary-${matchId}`);
      if (response) {
        const data = await response.json();
        return {
          data,
          cachedAt: response.headers.get('X-Cached-At'),
        };
      }
      return null;
    } catch (error) {
      console.warn('Failed to retrieve cached commentary:', error);
      return null;
    }
  }

  /**
   * Clear old caches
   */
  async clearOldCaches() {
    try {
      const cacheNames = await caches.keys();
      const oldCaches = cacheNames.filter(
        name =>
          !name.includes(CACHE_VERSION) &&
          (name.includes('matches') ||
            name.includes('scorecard') ||
            name.includes('balls') ||
            name.includes('commentary'))
      );

      await Promise.all(oldCaches.map(name => caches.delete(name)));
      console.log('Cleared old caches');
    } catch (error) {
      console.warn('Failed to clear old caches:', error);
    }
  }

  /**
   * Get cache statistics
   */
  async getCacheStats() {
    try {
      const estimate = await navigator.storage?.estimate?.();
      return {
        usage: estimate?.usage || 0,
        quota: estimate?.quota || 0,
        percentage: estimate ? (estimate.usage / estimate.quota) * 100 : 0,
      };
    } catch (error) {
      console.warn('Failed to get cache stats:', error);
      return null;
    }
  }
}

export const cacheService = new CacheService();
