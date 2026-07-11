import React from 'react';

export default function GrowthCard({ data }) {
  if (!data) return null;

  const score = data.growthScore || 5;
  const level = score >= 7 ? 'high' : score >= 5 ? 'mid' : 'low';

  return (
    <div className="research-card fade-in-up">
      <div className="card-header">
        <div className="card-icon">🚀</div>
        <h3>Growth Outlook</h3>
      </div>
      <div className="card-content">
        <div className="score-bar-container">
          <div className="score-bar-label"><span>Growth Potential</span><span>{score}/10</span></div>
          <div className="score-bar"><div className={`score-bar-fill ${level}`} style={{ width: `${score * 10}%` }} /></div>
        </div>

        {data.analystConsensus && <div className="info-row"><span className="info-label">Analyst Consensus</span><span className="info-value">{data.analystConsensus}</span></div>}
        {data.priceTarget && <div className="info-row"><span className="info-label">Price Target</span><span className="info-value">{data.priceTarget}</span></div>}
        {data.growthRate && <div className="info-row"><span className="info-label">Expected Growth</span><span className="info-value">{data.growthRate}</span></div>}

        {data.growthCatalysts && data.growthCatalysts.length > 0 && (
          <>
            <p style={{ marginTop: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>GROWTH CATALYSTS</p>
            {data.growthCatalysts.slice(0, 4).map((c, i) => (
              <div key={i} className="catalyst-item">
                <div className="catalyst-header">
                  <span className="catalyst-name">{c.catalyst}</span>
                  <span className="catalyst-timeline">{c.timeline}</span>
                </div>
                <div className="catalyst-desc">{c.description}</div>
              </div>
            ))}
          </>
        )}

        {data.nearTermOutlook && (
          <div style={{ marginTop: '1rem' }}>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 4 }}>NEAR-TERM (6-12 mo)</p>
            <p style={{ fontSize: '0.85rem', lineHeight: 1.6 }}>{data.nearTermOutlook}</p>
          </div>
        )}

        {data.longTermOutlook && (
          <div style={{ marginTop: '0.75rem' }}>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 4 }}>LONG-TERM (3-5 yr)</p>
            <p style={{ fontSize: '0.85rem', lineHeight: 1.6 }}>{data.longTermOutlook}</p>
          </div>
        )}

        <p style={{ marginTop: '1rem', fontSize: '0.85rem', lineHeight: 1.6 }}>{data.growthSummary}</p>
      </div>
    </div>
  );
}
