import React from 'react';

export default function RisksCard({ data }) {
  if (!data) return null;

  const score = data.riskScore || 5;
  const level = score >= 7 ? 'high' : score >= 5 ? 'mid' : 'low';

  return (
    <div className="research-card fade-in-up">
      <div className="card-header">
        <div className="card-icon">⚠️</div>
        <h3>Risk Assessment</h3>
      </div>
      <div className="card-content">
        <div className="score-bar-container">
          <div className="score-bar-label"><span>Risk Score (higher = riskier)</span><span>{score}/10</span></div>
          <div className="score-bar"><div className={`score-bar-fill ${level}`} style={{ width: `${score * 10}%` }} /></div>
        </div>

        <div className="info-row"><span className="info-label">Overall Risk</span><span className="info-value">{data.overallRiskLevel}</span></div>
        <div className="info-row"><span className="info-label">Regulatory</span><span className="info-value">{data.regulatoryEnvironment}</span></div>

        {data.risks && data.risks.length > 0 && (
          <>
            <p style={{ marginTop: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>IDENTIFIED RISKS</p>
            {data.risks.slice(0, 5).map((r, i) => (
              <div key={i} className={`risk-item ${r.severity}`}>
                <div className="risk-header">
                  <span className="risk-category">{r.category}</span>
                  <span className={`risk-severity ${r.severity}`}>{r.severity}</span>
                </div>
                <div className="risk-desc">{r.risk}</div>
              </div>
            ))}
          </>
        )}

        {data.redFlags && data.redFlags.length > 0 && data.redFlags[0] !== '' && (
          <>
            <p style={{ marginTop: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>RED FLAGS</p>
            <div className="tag-list">
              {data.redFlags.map((f, i) => <span key={i} className="tag red">{f}</span>)}
            </div>
          </>
        )}

        <p style={{ marginTop: '1rem', fontSize: '0.85rem', lineHeight: 1.6 }}>{data.riskSummary}</p>
      </div>
    </div>
  );
}
