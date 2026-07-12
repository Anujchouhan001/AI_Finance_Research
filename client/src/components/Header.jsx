import React from 'react';

export default function Header({ view, onViewChange }) {
  return (
    <header className="header fade-in-up" style={{ position: 'relative' }}>
      <div style={{ position: 'absolute', top: 0, right: 0, display: 'flex', gap: '0.5rem' }}>
        <button 
          onClick={() => onViewChange('search')} 
          className={view === 'search' ? 'btn-primary' : 'btn-secondary'}
          style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
        >
          🔍 New Search
        </button>
        <button 
          onClick={() => onViewChange('history')} 
          className={view === 'history' ? 'btn-primary' : 'btn-secondary'}
          style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
        >
          📚 History
        </button>
      </div>
      
      <div className="header-badge" style={{ marginTop: '2rem' }}>
        <span className="pulse-dot" />
        AI-Powered Research
      </div>
      <h1>InvestIQ</h1>
      <p>
        Enter any company name and our AI agent will research financials,
        market position, risks, and growth — then deliver a clear investment verdict.
      </p>
    </header>
  );
}
