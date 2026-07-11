import React from 'react';

export default function MarketCard({ data }) {
  if (!data) return null;

  const score = data.competitiveScore || 5;
  const level = score >= 7 ? 'high' : score >= 5 ? 'mid' : 'low';

  return (
    <div className="research-card fade-in-up">
      <div className="card-header">
        <div className="card-icon">🎯</div>
        <h3>Market & Competition</h3>
      </div>
      <div className="card-content">
        <div className="score-bar-container">
          <div className="score-bar-label"><span>Competitive Score</span><span>{score}/10</span></div>
          <div className="score-bar"><div className={`score-bar-fill ${level}`} style={{ width: `${score * 10}%` }} /></div>
        </div>

        <div className="info-row"><span className="info-label">Position</span><span className="info-value">{data.marketPosition}</span></div>
        <div className="info-row"><span className="info-label">Market Share</span><span className="info-value">{data.marketShare}</span></div>
        <div className="info-row"><span className="info-label">Moat</span><span className="info-value">{data.moatRating}</span></div>
        {data.tam && <div className="info-row"><span className="info-label">TAM</span><span className="info-value">{data.tam}</span></div>}

        {data.competitors && data.competitors.length > 0 && (
          <>
            <p style={{ marginTop: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>KEY COMPETITORS</p>
            {data.competitors.slice(0, 4).map((c, i) => (
              <div key={i} className="competitor-item">
                <span className="competitor-name">{c.name}</span>
                <span className={`competitor-threat ${c.threat}`}>{c.threat}</span>
              </div>
            ))}
          </>
        )}

        {data.industryTrends && data.industryTrends.length > 0 && (
          <>
            <p style={{ marginTop: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>INDUSTRY TRENDS</p>
            <div className="tag-list">
              {data.industryTrends.map((t, i) => <span key={i} className="tag">{t}</span>)}
            </div>
          </>
        )}

        <p style={{ marginTop: '1rem', fontSize: '0.85rem', lineHeight: 1.6 }}>{data.marketSummary}</p>
      </div>
    </div>
  );
}
