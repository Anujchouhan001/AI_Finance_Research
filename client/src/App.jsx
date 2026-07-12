import React, { useState, useCallback } from 'react';
import Header from './components/Header.jsx';
import SearchBar from './components/SearchBar.jsx';
import ProgressTracker from './components/ProgressTracker.jsx';
import ResultsDashboard from './components/ResultsDashboard.jsx';
import HistoryDashboard from './components/HistoryDashboard.jsx';

// In production, VITE_API_URL will be used (e.g. https://your-backend.onrender.com/api)
// In local dev, it falls back to '/api' which Vite proxies to localhost:5000
const API_BASE = import.meta.env.VITE_API_URL || '/api';

export default function App() {
  const [view, setView] = useState('search'); // 'search' | 'history'
  const [state, setState] = useState('idle'); // idle | loading | done | error
  const [companyName, setCompanyName] = useState('');
  const [steps, setSteps] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const startResearch = useCallback(async (name) => {
    setCompanyName(name);
    setState('loading');
    setSteps([]);
    setResult(null);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/research`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyName: name }),
      });

      if (!res.ok) throw new Error('Failed to start research');

      const { sessionId } = await res.json();

      // Connect to SSE stream
      const eventSource = new EventSource(`${API_BASE}/research/${sessionId}/stream`);

      eventSource.onmessage = (event) => {
        const data = JSON.parse(event.data);

        if (data.type === 'step') {
          setSteps(prev => [...prev, data.data]);
        } else if (data.type === 'result') {
          setResult(data.data);
          setState('done');
          eventSource.close();
        } else if (data.type === 'error') {
          setError(data.data);
          setState('error');
          eventSource.close();
        } else if (data.type === 'done') {
          eventSource.close();
        }
      };

      eventSource.onerror = () => {
        eventSource.close();
        // Check if we already got results via polling
        setTimeout(async () => {
          try {
            const pollRes = await fetch(`${API_BASE}/research/${sessionId}`);
            const session = await pollRes.json();
            if (session.status === 'completed' && session.result) {
              setResult(session.result);
              setState('done');
            } else if (session.status === 'error') {
              setError(session.error || 'Research failed');
              setState('error');
            }
          } catch {
            if (!result) {
              setError('Connection lost. Please try again.');
              setState('error');
            }
          }
        }, 1000);
      };
    } catch (err) {
      setError(err.message);
      setState('error');
    }
  }, []);

  const handleReset = () => {
    setState('idle');
    setCompanyName('');
    setSteps([]);
    setResult(null);
    setError(null);
  };

  return (
    <>
      <div className="bg-grid" />
      <div className="bg-glow" />
      <div className="app-container">
        <Header view={view} onViewChange={(v) => {
          setView(v);
          if (v === 'search') handleReset();
        }} />

        {view === 'history' ? (
          state === 'done' && result ? (
            <ResultsDashboard result={result} onReset={() => {
              setResult(null);
              setState('idle');
            }} />
          ) : (
            <HistoryDashboard onSelectReport={(historicalResult) => {
              setResult(historicalResult);
              setState('done');
            }} />
          )
        ) : (
          <>
            {(state === 'idle' || state === 'error') && (
              <SearchBar onSearch={startResearch} />
            )}

            {state === 'error' && (
              <div className="error-banner fade-in-up">
                <p>⚠️ {error}</p>
                <p style={{ marginTop: '0.5rem', fontSize: '0.85rem', opacity: 0.8 }}>
                  Please check your API key and try again.
                </p>
              </div>
            )}

            {state === 'loading' && (
              <ProgressTracker companyName={companyName} steps={steps} />
            )}

            {state === 'done' && result && (
              <ResultsDashboard result={result} onReset={handleReset} />
            )}
          </>
        )}

        <footer className="app-footer">
          <p>Built with React · Node.js · LangChain.js · Google Gemini</p>
          <p style={{ marginTop: '4px' }}>
            AI Investment Research Agent — <a href="https://altunilabs.ai" target="_blank" rel="noopener">InsideIIM × Altuni AI Labs</a>
          </p>
        </footer>
      </div>
    </>
  );
}
