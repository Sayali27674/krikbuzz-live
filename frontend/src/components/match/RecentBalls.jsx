import React from 'react';

export const RecentBalls = ({ balls = [] }) => {
  const recentBalls = balls.slice(-6); // Show last 6 deliveries

  if (!recentBalls || recentBalls.length === 0) {
    return (
      <div className="bg-dark-800 border border-dark-700 rounded-lg p-6">
        <h3 className="text-lg font-bold text-dark-100 mb-4">Recent Deliveries</h3>
        <p className="text-dark-400 text-center py-8">No deliveries yet</p>
      </div>
    );
  }

  const getBallColor = (ball) => {
    if (ball.isWicket) return 'bg-cricket-red';
    if (ball.totalRuns === 0) return 'bg-dark-700';
    if (ball.totalRuns === 4) return 'bg-cricket-green';
    if (ball.totalRuns === 6) return 'bg-cricket-orange';
    if (ball.isWicket) return 'bg-cricket-red';
    return 'bg-cricket-blue';
  };

  const getBallDisplay = (ball) => {
    if (ball.isWicket) return 'W';
    if (ball.extraType === 'WIDE') return 'Wd';
    if (ball.extraType === 'NO_BALL') return 'Nb';
    if (ball.extraType === 'BYE') return 'B';
    if (ball.extraType === 'LEG_BYE') return 'Lb';
    return ball.totalRuns;
  };

  return (
    <div className="bg-dark-800 border border-dark-700 rounded-lg p-6">
      <h3 className="text-lg font-bold text-dark-100 mb-4">Recent Deliveries (Last Over)</h3>

      <div className="flex gap-2 flex-wrap">
        {recentBalls.map((ball, idx) => (
          <div key={idx} className="text-center">
            <div
              className={`${getBallColor(ball)} rounded-lg w-10 h-10 flex items-center justify-center font-bold text-white mb-1 transition hover:scale-110`}
              title={ball.commentary || `Over ${ball.overNumber}.${ball.ballInOver}`}
            >
              {getBallDisplay(ball)}
            </div>
            <span className="text-xs text-dark-400">{ball.overNumber}.{ball.ballInOver}</span>
          </div>
        ))}
      </div>

      {recentBalls.length > 0 && (
        <div className="mt-4 p-4 bg-dark-900 rounded-lg border border-dark-700">
          <p className="text-dark-300">
            <span className="font-semibold">Last Delivery:</span> {recentBalls[recentBalls.length - 1].commentary}
          </p>
        </div>
      )}
    </div>
  );
};
