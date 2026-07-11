import React, { useState } from 'react';

const SUGGESTIONS = ['Apple', 'Tesla', 'Reliance Industries', 'NVIDIA', 'Tata Motors', 'Infosys', 'Google', 'Microsoft'];

export default function SearchBar({ onSearch }) {
  const [query, setQuery] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) onSearch(query.trim());
  };

  return (
    <div className="search-section fade-in-up">
      <form onSubmit={handleSubmit}>
        <div className="search-box">
          <input
            id="company-search-input"
            type="text"
            placeholder="Enter a company name (e.g. Tesla, Infosys, NVIDIA)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
          <button
            id="research-submit-btn"
            type="submit"
            className="search-btn"
            disabled={!query.trim()}
          >
            🔍 Research
          </button>
        </div>
      </form>
      <div className="search-suggestions">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            className="suggestion-chip"
            onClick={() => { setQuery(s); onSearch(s); }}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
