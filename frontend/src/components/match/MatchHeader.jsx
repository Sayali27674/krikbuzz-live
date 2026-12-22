import React from 'react';

export const MatchHeader = ({ match }) => {
  if (!match) return null;

  return (
    <div className="bg-gradient-to-r from-cricket-blue to-cricket-green rounded-lg p-6 mb-6">
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">{match.title}</h1>
          <p className="text-dark-200 opacity-90">{match.venue}</p>
        </div>

        <div className="flex gap-4">
          {match.innings && match.innings.length > 0 && (
            <div className="bg-white bg-opacity-20 rounded-lg px-6 py-4 backdrop-blur">
              <div className="text-white text-sm opacity-80">1st Innings</div>
              <div className="text-white text-2xl font-bold">
                {match.innings[0]?.totalRuns || 0}/{match.innings[0]?.wickets || 0}
              </div>
              <div className="text-white text-xs opacity-80">
                {match.innings[0] && `${Math.floor(match.innings[0].legalBalls / 6)}.${match.innings[0].legalBalls % 6} Ov`}
              </div>
            </div>
          )}

          {match.status === 'LIVE' && (
            <div className="bg-cricket-red bg-opacity-20 rounded-lg px-6 py-4 backdrop-blur">
              <div className="text-cricket-red text-sm opacity-80 font-semibold">LIVE</div>
              <div className="w-3 h-3 bg-cricket-red rounded-full inline-block animate-pulse"></div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
