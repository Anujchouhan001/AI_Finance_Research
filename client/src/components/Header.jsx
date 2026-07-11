import React from 'react';

export default function Header() {
  return (
    <header className="header fade-in-up">
      <div className="header-badge">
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
