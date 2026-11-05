import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { get } from "../api/client";
import { getMood } from "../moods";
import { formatShortDate } from "../utils/date";
import "./Throwback.css";

export default function Throwback() {
  const [throwbacks, setThrowbacks] = useState(null);

  useEffect(() => {
    get("/entries/throwback")
      .then((data) => setThrowbacks(data.throwbacks))
      .catch(() => setThrowbacks([]));
  }, []);

  const hasMemories = throwbacks && throwbacks.length > 0;

  return (
    <aside className="throwback">
      <p className="throwback-heading">◆ ON THIS DAY</p>

      {!hasMemories && (
        <p className="throwback-empty">
          No memories from this day yet — write a few more entries and
          they'll start showing up here.
        </p>
      )}

      {hasMemories && (
        <div className="throwback-items">
          {throwbacks.map((group) =>
            group.entries.map((entry) => {
              const mood = getMood(entry.mood);
              return (
                <Link key={entry.id} to={`/entries/${entry.id}`} className="throwback-item">
                  <span
                    className="throwback-item-avatar"
                    style={{ "--mood-color": mood?.color || "#e8dba0" }}
                  >
                    {mood?.emoji || "📝"}
                  </span>
                  <span className="throwback-item-text">
                    <span className="throwback-item-meta">
                      {group.label} · {formatShortDate(entry.created_at)}
                    </span>
                    <span className="throwback-item-title">{entry.title || "Untitled"}</span>
                  </span>
                </Link>
              );
            })
          )}
        </div>
      )}
    </aside>
  );
}
