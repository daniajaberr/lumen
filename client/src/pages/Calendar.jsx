import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import MoodBadge from "../components/MoodBadge";
import { get } from "../api/client";
import { getMood } from "../moods";
import { formatShortDate } from "../utils/date";
import "./Calendar.css";

const WEEKDAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

function toMonthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function toDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

function buildGrid(year, month) {
  const firstOfMonth = new Date(year, month, 1);
  const startOffset = firstOfMonth.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) cells.push(new Date(year, month, day));
  return cells;
}

export default function Calendar() {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [moodsByDate, setMoodsByDate] = useState({});
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedEntries, setSelectedEntries] = useState(null);
  const [error, setError] = useState(null);

  const monthKey = toMonthKey(cursor);
  const grid = useMemo(() => buildGrid(cursor.getFullYear(), cursor.getMonth()), [cursor]);
  const todayKey = toDateKey(new Date());

  useEffect(() => {
    get(`/entries/calendar?month=${monthKey}`)
      .then((data) => {
        const map = {};
        data.days.forEach((day) => {
          map[day.date] = day.moods;
        });
        setMoodsByDate(map);
      })
      .catch((err) => setError(err.message));
    setSelectedDate(null);
    setSelectedEntries(null);
  }, [monthKey]);

  function goToMonth(offset) {
    setCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() + offset, 1));
  }

  function selectDay(date) {
    const key = toDateKey(date);
    setSelectedDate(key);
    setSelectedEntries(null);
    get(`/entries?date=${key}`)
      .then((data) => setSelectedEntries(data.entries))
      .catch((err) => setError(err.message));
  }

  return (
    <AppLayout>
      <div className="calendar-header">
        <h1>Calendar</h1>
        <div className="calendar-nav">
          <button type="button" onClick={() => goToMonth(-1)} aria-label="Previous month">
            ‹
          </button>
          <span className="calendar-month-label">
            {cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
          </span>
          <button type="button" onClick={() => goToMonth(1)} aria-label="Next month">
            ›
          </button>
        </div>
      </div>

      {error && <p className="banner-error">⚠ {error}</p>}

      <div className="calendar-grid-wrap">
        <div className="calendar-weekdays">
          {WEEKDAY_LABELS.map((label, i) => (
            <span key={i}>{label}</span>
          ))}
        </div>
        <div className="calendar-grid">
          {grid.map((date, i) => {
            if (!date) return <div key={i} className="calendar-cell calendar-cell-empty" />;

            const key = toDateKey(date);
            const moods = moodsByDate[key] || [];

            return (
              <button
                key={i}
                type="button"
                className={`calendar-cell ${key === todayKey ? "calendar-cell-today" : ""} ${
                  key === selectedDate ? "calendar-cell-selected" : ""
                }`}
                onClick={() => selectDay(date)}
              >
                <span className="calendar-cell-number">{date.getDate()}</span>
                {moods.length > 0 && (
                  <span className="calendar-cell-dots">
                    {moods.slice(0, 4).map((mood) => (
                      <span
                        key={mood}
                        className="calendar-cell-dot"
                        style={{ "--mood-color": getMood(mood)?.color || "#ccc" }}
                      />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {selectedDate && (
        <div className="calendar-day-panel">
          <h2>{formatShortDate(`${selectedDate}T12:00:00`)}</h2>

          {selectedEntries === null && <p className="entries-loading">Loading…</p>}

          {selectedEntries && selectedEntries.length === 0 && (
            <p className="calendar-day-empty">No entries on this day.</p>
          )}

          {selectedEntries && selectedEntries.length > 0 && (
            <ul className="calendar-day-list">
              {selectedEntries.map((entry) => (
                <li key={entry.id}>
                  <Link to={`/entries/${entry.id}`} className="entry-card">
                    <div className="entry-card-header">
                      <span className="entry-card-title">{entry.title || "Untitled"}</span>
                    </div>
                    {entry.mood && (
                      <div className="entry-card-mood">
                        <MoodBadge mood={entry.mood} />
                      </div>
                    )}
                    <p className="entry-card-preview">{entry.body.split("\n")[0]}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </AppLayout>
  );
}
