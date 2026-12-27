import React from 'react';

export const InningsSummary = ({ innings = [] }) => {
  if (!innings || innings.length === 0) {
    return (
      <div className="bg-dark-800 border border-dark-700 rounded-lg p-6">
        <h3 className="text-lg font-bold text-dark-100 mb-4">Innings Summary</h3>
        <p className="text-dark-400 text-center py-8">No innings data</p>
      </div>
    );
  }

  return (
    <div className="bg-dark-800 border border-dark-700 rounded-lg p-6">
      <h3 className="text-lg font-bold text-dark-100 mb-4">Innings Summary</h3>

      <div className="space-y-4">
        {innings.map((inn, idx) => (
          <div key={idx} className="bg-dark-900 rounded-lg p-4 border border-dark-700">
            <div className="flex justify-between items-start mb-3">
              <div>
                <h4 className="font-bold text-dark-100">{inn.inningsNumber === 1 ? '1st' : '2nd'} Innings</h4>
                <p className="text-dark-400 text-sm">{inn.battingTeam} batting</p>
              </div>
              <span className={`px-3 py-1 rounded-full text-sm font-semibold ${inn.status === 'COMPLETED' ? 'bg-dark-700 text-dark-300' : 'bg-cricket-green bg-opacity-20 text-cricket-green'}`}>
                {inn.status === 'COMPLETED' ? 'Completed' : 'Ongoing'}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-4 mt-4">
              <div>
                <p className="text-dark-400 text-xs font-semibold mb-1">RUNS</p>
                <p className="text-2xl font-bold text-cricket-green">{inn.totalRuns}</p>
              </div>

              <div>
                <p className="text-dark-400 text-xs font-semibold mb-1">WICKETS</p>
                <p className="text-2xl font-bold text-cricket-orange">{inn.wickets}/10</p>
              </div>

              <div>
                <p className="text-dark-400 text-xs font-semibold mb-1">OVERS</p>
                <p className="text-2xl font-bold text-cricket-blue">
                  {typeof inn.overs === 'string' ? inn.overs : `${Math.floor(inn.legalBalls / 6)}.${inn.legalBalls % 6}`}
                </p>
              </div>

              <div>
                <p className="text-dark-400 text-xs font-semibold mb-1">RR</p>
                <p className="text-2xl font-bold text-dark-100">
                  {typeof inn.runRate === 'number' && inn.runRate > 0 ? inn.runRate.toFixed(2) : '0.00'}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
