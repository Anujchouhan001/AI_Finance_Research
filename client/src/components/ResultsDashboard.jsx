import React from 'react';
import VerdictBanner from './VerdictBanner.jsx';
import CompanyCard from './CompanyCard.jsx';
import FinancialsCard from './FinancialsCard.jsx';
import MarketCard from './MarketCard.jsx';
import RisksCard from './RisksCard.jsx';
import GrowthCard from './GrowthCard.jsx';
import ThesisCard from './ThesisCard.jsx';

export default function ResultsDashboard({ result, onReset }) {
  const { companyOverview, financials, marketPosition, risks, growthOutlook, verdict, metadata } = result;

  return (
    <div className="results-section fade-in-up">
      <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
        <button className="search-btn" onClick={onReset} style={{ margin: '0 auto' }}>
          ← Research Another Company
        </button>
      </div>

      <VerdictBanner verdict={verdict} />

      <ThesisCard verdict={verdict} />

      <div className="research-grid">
        <CompanyCard data={companyOverview} />
        <FinancialsCard data={financials} />
        <MarketCard data={marketPosition} />
        <RisksCard data={risks} />
        <GrowthCard data={growthOutlook} />
      </div>

      {metadata && (
        <div className="metadata-footer">
          <div className="metadata-item">🕐 Duration: <span>{metadata.researchDuration}</span></div>
          <div className="metadata-item">🔍 Searches: <span>{metadata.searchQueries}</span></div>
          <div className="metadata-item">🤖 LLM Calls: <span>{metadata.llmCalls}</span></div>
          <div className="metadata-item">📡 Model: <span>{metadata.model}</span></div>
        </div>
      )}
    </div>
  );
}
