import React from 'react';

export default function ThesisCard({ verdict }) {
  if (!verdict) return null;

  return (
    <div className="research-grid" style={{ marginBottom: '0' }}>
      <div className="research-card full-width-card fade-in-up">
        <div className="card-header">
          <div className="card-icon">📋</div>
          <h3>Investment Thesis & Summary</h3>
        </div>
        <div className="card-content">
          <div className="thesis-text">
            {verdict.investmentThesis || verdict.summary}
          </div>

          {verdict.keyStrengths && verdict.keyWeaknesses && (
            <div className="sw-grid" style={{ marginTop: '1.25rem' }}>
              <div className="sw-column strengths">
                <h4>✦ Key Strengths</h4>
                {verdict.keyStrengths.map((s, i) => (
                  <div key={i} className="sw-item">
                    <span className="sw-icon green">▲</span>
                    <span>{s}</span>
                  </div>
                ))}
              </div>
              <div className="sw-column weaknesses">
                <h4>✦ Key Weaknesses</h4>
                {verdict.keyWeaknesses.map((w, i) => (
                  <div key={i} className="sw-item">
                    <span className="sw-icon red">▼</span>
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.25rem', flexWrap: 'wrap' }}>
            {verdict.suggestedAction && (
              <div className="tag green">💡 {verdict.suggestedAction}</div>
            )}
            {verdict.timeHorizon && (
              <div className="tag">⏱ {verdict.timeHorizon}</div>
            )}
            {verdict.targetReturn && (
              <div className="tag amber">📈 {verdict.targetReturn}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
