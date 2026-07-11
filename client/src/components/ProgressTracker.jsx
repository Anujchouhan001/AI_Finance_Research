import React, { useState, useEffect } from 'react';

const PHASE_CONFIG = {
  company_overview: { label: 'Company Overview', icon: '🏢', desc: 'Business model & fundamentals' },
  financial_analysis: { label: 'Financial Analysis', icon: '📊', desc: 'Revenue, profitability & valuation' },
  market_analysis: { label: 'Market Position', icon: '🎯', desc: 'Competition & market dynamics' },
  risk_assessment: { label: 'Risk Assessment', icon: '⚠️', desc: 'Risks, red flags & concerns' },
  growth_outlook: { label: 'Growth Outlook', icon: '🚀', desc: 'Catalysts & future potential' },
  verdict: { label: 'Investment Verdict', icon: '⚖️', desc: 'Final recommendation' },
};

const PHASES = Object.keys(PHASE_CONFIG);

export default function ProgressTracker({ companyName, steps }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setElapsed(e => e + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  // Determine phase statuses
  const completedPhases = new Set();
  let activePhase = null;

  steps.forEach(step => {
    if (step.status === 'complete') completedPhases.add(step.phase);
    if (step.status === 'searching' || step.status === 'analyzing') activePhase = step.phase;
  });

  const completedCount = completedPhases.size;
  const progress = (completedCount / PHASES.length) * 100;

  const formatTime = (s) => `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;

  return (
    <div className="progress-section fade-in-up">
      <div className="progress-header">
        <h2 className="shimmer-text">Researching {companyName}...</h2>
        <span className="progress-timer">⏱ {formatTime(elapsed)}</span>
      </div>

      <div className="progress-bar-container">
        <div className="progress-bar" style={{ width: `${progress}%` }} />
      </div>

      <div className="step-list">
        {PHASES.map((phase) => {
          const config = PHASE_CONFIG[phase];
          const isComplete = completedPhases.has(phase);
          const isActive = activePhase === phase;
          const status = isComplete ? 'complete' : isActive ? 'active' : 'pending';

          // Get latest message for this phase
          const phaseSteps = steps.filter(s => s.phase === phase);
          const latestMsg = phaseSteps.length > 0 ? phaseSteps[phaseSteps.length - 1].message : config.desc;

          return (
            <div key={phase} className={`step-item ${status}`}>
              <div className={`step-icon ${status}`}>
                {isComplete ? '✓' : config.icon}
              </div>
              <div className="step-info">
                <div className="step-title">{config.label}</div>
                <div className="step-desc">{latestMsg}</div>
              </div>
              {isActive && <div className="spinner" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
