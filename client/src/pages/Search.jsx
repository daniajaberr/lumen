import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import MoodBadge from "../components/MoodBadge";
import { get } from "../api/client";
import { formatShortDate } from "../utils/date";
import "./Search.css";

function highlight(text, query) {
  if (!query) return text;
  const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig"));
  return parts.map((part, i) =>
    part.toLowerCase() === query.toLowerCase() ? (
      <mark key={i}>{part}</mark>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

function snippetAround(body, query) {
  const index = body.toLowerCase().indexOf(query.toLowerCase());
  if (index === -1) return body.slice(0, 160);

  const start = Math.max(0, index - 60);
  const end = Math.min(body.length, index + query.length + 60);
  return `${start > 0 ? "…" : ""}${body.slice(start, end)}${end < body.length ? "…" : ""}`;
}

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const q = searchParams.get("q") || "";
    if (!q) {
      setResults(null);
      return;
    }
    get(`/entries?q=${encodeURIComponent(q)}`)
      .then((data) => setResults(data.entries))
      .catch((err) => setError(err.message));
  }, [searchParams]);

  function handleSubmit(e) {
    e.preventDefault();
    setSearchParams(query.trim() ? { q: query.trim() } : {});
  }

  const activeQuery = searchParams.get("q") || "";

  return (
    <AppLayout>
      <h1 className="search-title">Search</h1>

      <form className="search-form" onSubmit={handleSubmit}>
        <input
          type="text"
          className="search-input"
          placeholder="Search your entries…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button
            type="button"
            className="search-clear"
            onClick={() => {
              setQuery("");
              setSearchParams({});
            }}
          >
            ✕
          </button>
        )}
      </form>

      {error && <p className="banner-error">⚠ {error}</p>}

      {activeQuery && results && (
        <p className="search-count">
          {results.length} {results.length === 1 ? "entry" : "entries"} mention "{activeQuery}"
        </p>
      )}

      {activeQuery && results && results.length === 0 && (
        <p className="search-empty">No entries match "{activeQuery}". Try a different word.</p>
      )}

      {results && results.length > 0 && (
        <ul className="search-results">
          {results.map((entry) => (
            <li key={entry.id}>
              <Link to={`/entries/${entry.id}`} className="entry-card">
                <div className="entry-card-header">
                  <span className="entry-card-title">
                    {highlight(entry.title || "Untitled", activeQuery)}
                  </span>
                  <span className="entry-card-date">{formatShortDate(entry.created_at)}</span>
                </div>
                {entry.mood && (
                  <div className="entry-card-mood">
                    <MoodBadge mood={entry.mood} />
                  </div>
                )}
                <p className="entry-card-preview">
                  {highlight(snippetAround(entry.body, activeQuery), activeQuery)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AppLayout>
  );
}
