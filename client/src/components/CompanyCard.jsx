import React from 'react';

export default function CompanyCard({ data }) {
  if (!data) return null;

  return (
    <div className="research-card fade-in-up">
      <div className="card-header">
        <div className="card-icon">🏢</div>
        <h3>Company Overview</h3>
      </div>
      <div className="card-content">
        <div className="info-row"><span className="info-label">Company</span><span className="info-value">{data.companyName}</span></div>
        <div className="info-row"><span className="info-label">Ticker</span><span className="info-value">{data.ticker}</span></div>
        <div className="info-row"><span className="info-label">Sector</span><span className="info-value">{data.sector}</span></div>
        <div className="info-row"><span className="info-label">Industry</span><span className="info-value">{data.industry}</span></div>
        <div className="info-row"><span className="info-label">Founded</span><span className="info-value">{data.founded}</span></div>
        <div className="info-row"><span className="info-label">HQ</span><span className="info-value">{data.headquarters}</span></div>
        <div className="info-row"><span className="info-label">CEO</span><span className="info-value">{data.ceo}</span></div>
        <div className="info-row"><span className="info-label">Employees</span><span className="info-value">{data.employees}</span></div>
        {data.marketCap && <div className="info-row"><span className="info-label">Market Cap</span><span className="info-value">{data.marketCap}</span></div>}

        <p style={{ marginTop: '1rem', fontSize: '0.85rem', lineHeight: 1.6 }}>{data.description}</p>

        {data.keyProducts && data.keyProducts.length > 0 && (
          <>
            <p style={{ marginTop: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>KEY PRODUCTS</p>
            <div className="tag-list">
              {data.keyProducts.map((p, i) => <span key={i} className="tag">{p}</span>)}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
