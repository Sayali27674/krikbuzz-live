import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Menu, X, LogOut } from 'lucide-react';
import { useState } from 'react';

export const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
    setIsOpen(false);
  };

  return (
    <nav className="bg-dark-800 border-b border-dark-700 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center gap-2 font-bold text-xl text-cricket-blue hover:text-cricket-orange transition"
          >
            <div className="w-8 h-8 bg-gradient-to-br from-cricket-blue to-cricket-orange rounded-lg"></div>
            Krikbuzz Live
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-6">
            <Link
              to="/matches"
              className="text-dark-100 hover:text-cricket-blue transition"
            >
              Matches
            </Link>
            {isAuthenticated ? (
              <>
                <Link
                  to="/leaderboard"
                  className="text-dark-100 hover:text-cricket-blue transition"
                >
                  Leaderboard
                </Link>
                <Link
                  to="/dashboard"
                  className="text-dark-100 hover:text-cricket-blue transition"
                >
                  Dashboard
                </Link>
                <Link
                  to="/profile"
                  className="text-dark-100 hover:text-cricket-blue transition"
                >
                  {user?.name || 'Profile'}
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 px-4 py-2 bg-cricket-red text-white rounded-lg hover:bg-red-600 transition"
                >
                  <LogOut size={18} />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-dark-100 hover:text-cricket-blue transition"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="px-4 py-2 bg-cricket-blue text-white rounded-lg hover:bg-blue-600 transition"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="md:hidden text-dark-100 hover:text-cricket-blue"
          >
            {isOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {isOpen && (
          <div className="md:hidden pb-4 border-t border-dark-700 pt-4">
            <Link
              to="/matches"
              className="block px-4 py-2 text-dark-100 hover:text-cricket-blue transition"
              onClick={() => setIsOpen(false)}
            >
              Matches
            </Link>
            {isAuthenticated ? (
              <>
                <Link
                  to="/dashboard"
                  className="block px-4 py-2 text-dark-100 hover:text-cricket-blue transition"
                  onClick={() => setIsOpen(false)}
                >
                  Dashboard
                </Link>
                <Link
                  to="/profile"
                  className="block px-4 py-2 text-dark-100 hover:text-cricket-blue transition"
                  onClick={() => setIsOpen(false)}
                >
                  {user?.name || 'Profile'}
                </Link>
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-4 py-2 text-cricket-red hover:bg-dark-700 rounded transition"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="block px-4 py-2 text-dark-100 hover:text-cricket-blue transition"
                  onClick={() => setIsOpen(false)}
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="block px-4 py-2 text-cricket-blue font-semibold hover:bg-dark-700 rounded transition"
                  onClick={() => setIsOpen(false)}
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  );
};
