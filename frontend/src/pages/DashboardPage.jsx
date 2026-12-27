import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Zap, Users, TrendingUp, Calendar } from 'lucide-react';

export const DashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="bg-dark-900 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Welcome Header */}
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-dark-100 mb-2">
            Welcome back, {user?.name}! 👋
          </h1>
          <p className="text-dark-400">
            {user?.role === 'ADMIN' ? 'Admin Dashboard' : 'Your cricket hub'}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid md:grid-cols-4 gap-6 mb-12">
          {/* Stat Card 1 */}
          <div className="bg-dark-800 border border-dark-700 rounded-lg p-6 hover:border-cricket-blue transition">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-dark-300 font-semibold">Predictions</h3>
              <Zap className="text-cricket-blue" size={24} />
            </div>
            <p className="text-3xl font-bold text-dark-100">0</p>
            <p className="text-dark-400 text-sm">This season</p>
          </div>

          {/* Stat Card 2 */}
          <div className="bg-dark-800 border border-dark-700 rounded-lg p-6 hover:border-cricket-green transition">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-dark-300 font-semibold">Accuracy</h3>
              <TrendingUp className="text-cricket-green" size={24} />
            </div>
            <p className="text-3xl font-bold text-dark-100">-</p>
            <p className="text-dark-400 text-sm">Win rate</p>
          </div>

          {/* Stat Card 3 */}
          <div className="bg-dark-800 border border-dark-700 rounded-lg p-6 hover:border-cricket-orange transition">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-dark-300 font-semibold">Followers</h3>
              <Users className="text-cricket-orange" size={24} />
            </div>
            <p className="text-3xl font-bold text-dark-100">0</p>
            <p className="text-dark-400 text-sm">Community size</p>
          </div>

          {/* Stat Card 4 */}
          <div className="bg-dark-800 border border-dark-700 rounded-lg p-6 hover:border-cricket-blue transition">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-dark-300 font-semibold">Matches</h3>
              <Calendar className="text-cricket-blue" size={24} />
            </div>
            <p className="text-3xl font-bold text-dark-100">0</p>
            <p className="text-dark-400 text-sm">Upcoming</p>
          </div>
        </div>

        {/* Empty State */}
        <div className="bg-dark-800 border border-dark-700 rounded-lg p-12 text-center">
          <h2 className="text-2xl font-bold text-dark-100 mb-3">No matches yet</h2>
          <p className="text-dark-400 mb-6 max-w-md mx-auto">
            There are no active matches at the moment. Check back soon to make predictions
            and join the community!
          </p>
          <button 
            onClick={() => navigate('/matches')}
            className="px-6 py-2 bg-cricket-blue text-white rounded-lg hover:bg-blue-600 transition font-semibold"
          >
            Explore Upcoming Matches
          </button>
        </div>

        {/* Coming Soon Message */}
        {user?.role === 'ADMIN' && (
          <div className="mt-12 bg-dark-800 border-l-4 border-cricket-orange rounded-lg p-6">
            <h3 className="text-lg font-bold text-dark-100 mb-2">Admin Features</h3>
            <p className="text-dark-400">
              Admin dashboard and match management features will be available in Phase 2.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
