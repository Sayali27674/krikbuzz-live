import React from 'react';
import { useAuth } from '../hooks/useAuth';
import { User, Mail, Calendar, Badge } from 'lucide-react';

export const ProfilePage = () => {
  const { user } = useAuth();

  return (
    <div className="bg-dark-900 min-h-screen py-8">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-4xl font-bold text-dark-100 mb-8">Your Profile</h1>

        {/* Profile Card */}
        <div className="bg-dark-800 border border-dark-700 rounded-lg p-8">
          {/* Avatar */}
          <div className="flex items-center gap-6 mb-8 pb-8 border-b border-dark-700">
            <div className="w-20 h-20 bg-gradient-to-br from-cricket-blue to-cricket-orange rounded-full flex items-center justify-center">
              <User size={40} className="text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-dark-100 mb-2">{user?.name}</h2>
              <div className="flex items-center gap-2">
                <Badge className="text-cricket-green" size={16} />
                <span className="text-dark-300 capitalize">
                  {user?.role === 'ADMIN' ? 'Administrator' : 'Cricket Fan'}
                </span>
              </div>
            </div>
          </div>

          {/* Profile Details */}
          <div className="space-y-6">
            {/* Email */}
            <div>
              <div className="flex items-center gap-3 mb-2">
                <Mail size={20} className="text-cricket-blue" />
                <label className="text-sm font-medium text-dark-400">Email Address</label>
              </div>
              <p className="text-lg text-dark-100 ml-8">{user?.email}</p>
            </div>

            {/* Account Created */}
            <div>
              <div className="flex items-center gap-3 mb-2">
                <Calendar size={20} className="text-cricket-green" />
                <label className="text-sm font-medium text-dark-400">Member Since</label>
              </div>
              <p className="text-lg text-dark-100 ml-8">
                {user?.createdAt
                  ? new Date(user.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })
                  : 'Recently joined'}
              </p>
            </div>

            {/* Role */}
            <div>
              <div className="flex items-center gap-3 mb-2">
                <Badge size={20} className="text-cricket-orange" />
                <label className="text-sm font-medium text-dark-400">Account Type</label>
              </div>
              <p className="text-lg text-dark-100 ml-8 capitalize">
                {user?.role === 'ADMIN' ? 'Administrator' : 'Cricket Fan'}
              </p>
            </div>
          </div>

          {/* Coming Soon */}
          <div className="mt-10 pt-8 border-t border-dark-700">
            <p className="text-dark-400 text-sm">
              More profile features and customization options coming in Phase 2.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
