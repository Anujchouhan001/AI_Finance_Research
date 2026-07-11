import React from 'react';

export default function FinancialsCard({ data }) {
  if (!data) return null;

  const score = data.financialScore || 5;
  const level = score >= 7 ? 'high' : score >= 5 ? 'mid' : 'low';

  return (
    <div className="research-card fade-in-up">
      <div className="card-header">
        <div className="card-icon">📊</div>
        <h3>Financial Analysis</h3>
      </div>
      <div className="card-content">
        <div className="score-bar-container">
          <div className="score-bar-label"><span>Financial Health Score</span><span>{score}/10</span></div>
          <div className="score-bar"><div className={`score-bar-fill ${level}`} style={{ width: `${score * 10}%` }} /></div>
        </div>

        {data.revenue && (
          <>
            <p style={{ marginTop: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>REVENUE</p>
            <div className="info-row"><span className="info-label">Latest</span><span className="info-value">{data.revenue.latest}</span></div>
            <div className="info-row"><span className="info-label">Growth</span><span className="info-value">{data.revenue.growth}</span></div>
            <div className="info-row"><span className="info-label">Trend</span><span className="info-value">{data.revenue.trend}</span></div>
          </>
        )}

        {data.profitability && (
          <>
            <p style={{ marginTop: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>PROFITABILITY</p>
            <div className="info-row"><span className="info-label">Net Income</span><span className="info-value">{data.profitability.netIncome}</span></div>
            <div className="info-row"><span className="info-label">Profit Margin</span><span className="info-value">{data.profitability.profitMargin}</span></div>
          </>
        )}

        {data.valuation && (
          <>
            <p style={{ marginTop: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>VALUATION</p>
            <div className="info-row"><span className="info-label">P/E Ratio</span><span className="info-value">{data.valuation.peRatio}</span></div>
            <div className="info-row"><span className="info-label">Assessment</span><span className="info-value">{data.valuation.assessment}</span></div>
          </>
        )}

        {data.balanceSheet && (
          <>
            <p style={{ marginTop: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>BALANCE SHEET</p>
            <div className="info-row"><span className="info-label">Debt</span><span className="info-value">{data.balanceSheet.totalDebt}</span></div>
            <div className="info-row"><span className="info-label">Cash</span><span className="info-value">{data.balanceSheet.cashPosition}</span></div>
            <div className="info-row"><span className="info-label">Health</span><span className="info-value">{data.balanceSheet.health}</span></div>
          </>
        )}

        <p style={{ marginTop: '1rem', fontSize: '0.85rem', lineHeight: 1.6 }}>{data.financialSummary}</p>
      </div>
    </div>
  );
}
