import React, { useState, useEffect } from 'react';

export default function HistoryDashboard({ onSelectReport }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchHistory() {
      try {
        const API_BASE = import.meta.env.VITE_API_URL || '/api';
        const res = await fetch(`${API_BASE}/research/history`);
        if (!res.ok) throw new Error('Failed to fetch history');
        const data = await res.json();
        setHistory(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchHistory();
  }, []);

  if (loading) {
    return (
      <div className="card fade-in-up" style={{ textAlign: 'center', padding: '3rem' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Loading history...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-banner fade-in-up">
        <p>⚠️ {error}</p>
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <div className="card fade-in-up" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: 'var(--text-primary)' }}>No Research History</h2>
        <p style={{ color: 'var(--text-secondary)' }}>Your past AI research reports will appear here.</p>
      </div>
    );
  }

  return (
    <div className="fade-in-up">
      <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem', color: 'var(--text-primary)' }}>
        Research History
      </h2>
      <div className="history-grid">
        {history.map((session) => {
          const isCompleted = session.status === 'completed';
          const isError = session.status === 'error';
          const date = new Date(session.createdAt).toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          });

          // Extract basic info if available
          const score = isCompleted && session.result?.verdict?.overallScore;
          const recommendation = isCompleted && session.result?.verdict?.recommendation;

          return (
            <div key={session.id} className="card history-card" onClick={() => isCompleted && onSelectReport(session.result)}>
              <div className="history-card-header">
                <h3 className="history-company">{session.companyName}</h3>
                <span className={`status-badge status-${session.status}`}>
                  {session.status}
                </span>
              </div>
              
              <div className="history-card-body">
                <p className="history-date">📅 {date}</p>
                
                {isCompleted && score && (
                  <div className="history-score">
                    <span className="score-value">{score}/10</span>
                    <span className={`recommendation-badge rec-${recommendation?.toLowerCase().replace(' ', '-')}`}>
                      {recommendation}
                    </span>
                  </div>
                )}
                
                {isError && (
                  <p className="history-error-text" title={session.error}>
                    ⚠️ {session.error || 'Failed to complete'}
                  </p>
                )}
              </div>
              
              <div className="history-card-footer">
                {isCompleted ? (
                  <button className="btn-secondary" style={{ width: '100%', padding: '0.6rem' }}>
                    View Full Report
                  </button>
                ) : isError ? (
                  <button className="btn-secondary" disabled style={{ width: '100%', padding: '0.6rem', opacity: 0.5 }}>
                    Failed
                  </button>
                ) : (
                  <button className="btn-secondary" disabled style={{ width: '100%', padding: '0.6rem', opacity: 0.5 }}>
                    Processing...
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
