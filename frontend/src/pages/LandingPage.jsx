import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ArrowRight, Zap, Users, TrendingUp } from 'lucide-react';

export const LandingPage = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="bg-dark-900 text-dark-100 min-h-screen">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center">
          <h1 className="text-5xl sm:text-6xl font-bold mb-6 bg-gradient-to-r from-cricket-blue via-cricket-green to-cricket-orange bg-clip-text text-transparent">
            Krikbuzz Live
          </h1>
          <p className="text-xl text-dark-300 mb-8 max-w-2xl mx-auto">
            Experience cricket like never before. Make real-time predictions, follow live
            commentary, and compete with fans worldwide.
          </p>

          {!isAuthenticated ? (
            <div className="flex gap-4 justify-center flex-wrap">
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 px-6 py-3 bg-cricket-blue text-white rounded-lg font-semibold hover:bg-blue-600 transition"
              >
                Get Started <ArrowRight size={20} />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-3 border border-dark-500 text-dark-100 rounded-lg font-semibold hover:bg-dark-800 transition"
              >
                Sign In
              </Link>
            </div>
          ) : (
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 px-6 py-3 bg-cricket-green text-white rounded-lg font-semibold hover:bg-green-600 transition"
            >
              Go to Dashboard <ArrowRight size={20} />
            </Link>
          )}
        </div>
      </section>

      {/* Features Section */}
      <section className="bg-dark-800 py-20 border-t border-dark-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12">Why Krikbuzz Live?</h2>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="bg-dark-900 p-6 rounded-lg border border-dark-700 hover:border-cricket-blue transition">
              <div className="w-12 h-12 bg-cricket-blue rounded-lg flex items-center justify-center mb-4">
                <Zap size={24} className="text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Live Predictions</h3>
              <p className="text-dark-300">
                Make real-time predictions on match outcomes with confidence scoring.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="bg-dark-900 p-6 rounded-lg border border-dark-700 hover:border-cricket-green transition">
              <div className="w-12 h-12 bg-cricket-green rounded-lg flex items-center justify-center mb-4">
                <Users size={24} className="text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Community Chat</h3>
              <p className="text-dark-300">
                Connect with thousands of cricket fans and discuss live matches.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-dark-900 p-6 rounded-lg border border-dark-700 hover:border-cricket-orange transition">
              <div className="w-12 h-12 bg-cricket-orange rounded-lg flex items-center justify-center mb-4">
                <TrendingUp size={24} className="text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Expert Commentary</h3>
              <p className="text-dark-300">
                Get insightful commentary and analysis from cricket experts.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <h2 className="text-3xl font-bold mb-6">Ready to join the action?</h2>
        {!isAuthenticated && (
          <Link
            to="/signup"
            className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-cricket-blue to-cricket-orange text-white rounded-lg font-semibold hover:shadow-lg transition"
          >
            Start Predicting Now <ArrowRight size={20} />
          </Link>
        )}
      </section>
    </div>
  );
};
