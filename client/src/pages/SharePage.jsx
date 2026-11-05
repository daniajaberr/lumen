import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Logo from "../components/Logo";
import MoodBadge from "../components/MoodBadge";
import MiniMap from "../components/MiniMap";
import { get } from "../api/client";
import { formatDateTime } from "../utils/date";
import "./SharePage.css";

const API_URL = import.meta.env.VITE_API_URL;

export default function SharePage() {
  const { token } = useParams();
  const [entry, setEntry] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    get(`/share/${token}`)
      .then((data) => setEntry(data.entry))
      .catch((err) => setError(err.message));
  }, [token]);

  return (
    <div className="share-page">
      <header className="share-page-header">
        <Logo to="/" />
      </header>

      <main className="share-page-main">
        {error && <p className="banner-error">⚠ {error}</p>}

        {!error && !entry && <p className="entries-loading">Loading…</p>}

        {entry && (
          <div className="share-page-card">
            <p className="share-page-banner">👁 Shared, read-only view</p>

            {entry.mood && (
              <div className="single-entry-mood">
                <MoodBadge mood={entry.mood} />
              </div>
            )}
            <h1>{entry.title || "Untitled"}</h1>
            <p className="single-entry-meta">Written {formatDateTime(entry.created_at)}</p>
            <hr />
            <div className="single-entry-body">
              {entry.body.split("\n").map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>

            {entry.photos && entry.photos.length > 0 && (
              <div className="single-entry-photos">
                {entry.photos.map((photo) => (
                  <img
                    key={photo.id}
                    src={`${API_URL}/share/${token}/photos/${photo.id}/file`}
                    alt=""
                  />
                ))}
              </div>
            )}

            {entry.latitude != null && entry.longitude != null && (
              <>
                <MiniMap
                  latitude={parseFloat(entry.latitude)}
                  longitude={parseFloat(entry.longitude)}
                />
                {entry.location_name && (
                  <p className="single-entry-location">📍 {entry.location_name}</p>
                )}
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
