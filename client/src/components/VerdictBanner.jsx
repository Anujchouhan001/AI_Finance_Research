import React from 'react';

export default function VerdictBanner({ verdict }) {
  if (!verdict) return null;
  const isInvest = verdict.verdict === 'INVEST';
  const cls = isInvest ? 'invest' : 'pass';

  return (
    <div className={`verdict-banner ${cls} fade-in-up`}>
      <div className="verdict-label">Investment Verdict</div>
      <div className={`verdict-decision ${cls}`}>{verdict.verdict}</div>
      <div className="verdict-confidence">
        {verdict.recommendation} · {verdict.confidence} Confidence
      </div>
      <div className="verdict-score">
        <span className="score-value">{verdict.overallScore}</span>
        <span className="score-max">/ 10</span>
      </div>

      {verdict.scoreBreakdown && (
        <div style={{ maxWidth: 500, margin: '1.5rem auto 0', textAlign: 'left' }}>
          {Object.entries(verdict.scoreBreakdown).map(([key, val]) => {
            const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase());
            const pct = (val / 10) * 100;
            const level = val >= 7 ? 'high' : val >= 5 ? 'mid' : 'low';
            return (
              <div key={key} className="score-bar-container">
                <div className="score-bar-label">
                  <span>{label}</span>
                  <span>{val}/10</span>
                </div>
                <div className="score-bar">
                  <div className={`score-bar-fill ${level}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
