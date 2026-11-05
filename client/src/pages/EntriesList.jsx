import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import MoodBadge from "../components/MoodBadge";
import Throwback from "../components/Throwback";
import { useAuth } from "../context/AuthContext";
import { get } from "../api/client";
import { formatLongDate, formatShortDate } from "../utils/date";
import icon from "../assets/icon.png";
import "./EntriesList.css";

const PROMPTS = ["One small good thing...", "Right now I feel...", "Today I noticed..."];

const HOW_IT_WORKS = [
  { emoji: "✏️", title: "Write", body: "A line or a page — whatever today needs." },
  { emoji: "🙂", title: "Reflect", body: "Tag a mood if you want to track how you've been." },
  { emoji: "🔁", title: "Look back", body: "Search, scroll the calendar, or get a throwback." },
];

function bodyPreview(body) {
  const firstLine = body.split("\n").find((line) => line.trim() !== "") || "";
  return firstLine.length > 140 ? `${firstLine.slice(0, 140)}…` : firstLine;
}

export default function EntriesList() {
  const { user } = useAuth();
  const [entries, setEntries] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    get("/entries")
      .then((data) => setEntries(data.entries))
      .catch((err) => setError(err.message));
  }, []);

  const firstName = user?.name?.split(" ")[0];
  const today = new Date();

  const weekAgo = new Date(today);
  weekAgo.setDate(weekAgo.getDate() - 7);
  const thisWeekCount = entries
    ? entries.filter((entry) => new Date(entry.created_at) >= weekAgo).length
    : 0;

  return (
    <AppLayout>
      <header className="entries-header">
        <p className="entries-date">
          <span className="entries-date-dot" />
          {formatLongDate(today.toISOString())}
        </p>
        <h1 className="entries-greeting">Good morning, {firstName}</h1>
        {entries && entries.length > 0 && (
          <p className="entries-stats">
            {entries.length} {entries.length === 1 ? "entry" : "entries"} · {thisWeekCount}{" "}
            this week
          </p>
        )}
      </header>

      {error && <p className="banner-error">⚠ {error}</p>}

      {entries === null && !error && <p className="entries-loading">Loading…</p>}

      {entries && entries.length === 0 && (
        <div className="entries-empty-wrap">
          <div className="entries-empty">
            <div className="entries-empty-glow">
              <img src={icon} alt="" className="entries-empty-icon" />
            </div>
            <h2>Your first page is waiting</h2>
            <p>
              One line is plenty. What happened today, how it felt, or one
              small good thing. Lumen keeps it just for you.
            </p>
            <Link to="/entries/new" className="btn btn-primary">
              Write your first entry
            </Link>
            <div className="entries-empty-prompts">
              {PROMPTS.map((prompt) => (
                <span key={prompt} className="entries-empty-prompt">
                  {prompt}
                </span>
              ))}
            </div>
          </div>

          <div className="how-it-works">
            {HOW_IT_WORKS.map((step) => (
              <div key={step.title} className="how-it-works-step">
                <span className="how-it-works-emoji">{step.emoji}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {entries && entries.length > 0 && (
        <div className="entries-columns">
          <ul className="entries-list">
            {entries.map((entry) => (
              <li key={entry.id}>
                <Link to={`/entries/${entry.id}`} className="entry-card">
                  <div className="entry-card-header">
                    <span className="entry-card-title">{entry.title || "Untitled"}</span>
                    <span className="entry-card-date">{formatShortDate(entry.created_at)}</span>
                  </div>
                  {entry.mood && (
                    <div className="entry-card-mood">
                      <MoodBadge mood={entry.mood} />
                    </div>
                  )}
                  <p className="entry-card-preview">{bodyPreview(entry.body)}</p>
                </Link>
              </li>
            ))}
          </ul>

          <Throwback />
        </div>
      )}
    </AppLayout>
  );
}
