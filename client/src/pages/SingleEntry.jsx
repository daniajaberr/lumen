import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import ConfirmDialog from "../components/ConfirmDialog";
import ShareDialog from "../components/ShareDialog";
import MoodBadge from "../components/MoodBadge";
import MiniMap from "../components/MiniMap";
import { del, get, photoUrl, downloadFile } from "../api/client";
import { formatDateTime } from "../utils/date";
import "./SingleEntry.css";

export default function SingleEntry() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [entry, setEntry] = useState(null);
  const [error, setError] = useState(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    get(`/entries/${id}`)
      .then((data) => setEntry(data.entry))
      .catch((err) => setError(err.message));
  }, [id]);

  async function handleDelete() {
    setDeleting(true);
    try {
      await del(`/entries/${id}`);
      navigate("/entries");
    } catch (err) {
      setError(err.message);
      setDeleting(false);
      setConfirmingDelete(false);
    }
  }

  async function handleExport() {
    setExporting(true);
    try {
      await downloadFile(`/entries/${id}/export`, `entry-${id}.pdf`);
    } catch (err) {
      setError(err.message);
    } finally {
      setExporting(false);
    }
  }

  if (error) {
    return (
      <AppLayout>
        <p className="banner-error">⚠ {error}</p>
        <Link to="/entries" className="btn btn-secondary">
          Back to entries
        </Link>
      </AppLayout>
    );
  }

  if (!entry) {
    return (
      <AppLayout>
        <p className="entries-loading">Loading…</p>
      </AppLayout>
    );
  }

  const wasEdited = entry.updated_at !== entry.created_at;
  const hasLocation = entry.latitude != null && entry.longitude != null;

  return (
    <AppLayout>
      <Link to="/entries" className="single-entry-back">
        ← All entries
      </Link>

      <div className="single-entry-card">
        {entry.mood && (
          <div className="single-entry-mood">
            <MoodBadge mood={entry.mood} />
          </div>
        )}
        <h1>{entry.title || "Untitled"}</h1>
        <p className="single-entry-meta">
          Written {formatDateTime(entry.created_at)}
          {wasEdited && <> · Last edited {formatDateTime(entry.updated_at)}</>}
        </p>
        <hr />
        <div className="single-entry-body">
          {entry.body.split("\n").map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>

        {entry.photos && entry.photos.length > 0 && (
          <div className="single-entry-photos">
            {entry.photos.map((photo) => (
              <a
                key={photo.id}
                href={photoUrl(entry.id, photo.id)}
                target="_blank"
                rel="noreferrer"
              >
                <img src={photoUrl(entry.id, photo.id)} alt="" />
              </a>
            ))}
          </div>
        )}

        {hasLocation && (
          <>
            <MiniMap latitude={parseFloat(entry.latitude)} longitude={parseFloat(entry.longitude)} />
            {entry.location_name && (
              <p className="single-entry-location">📍 {entry.location_name}</p>
            )}
          </>
        )}
      </div>

      <div className="single-entry-actions">
        <Link to={`/entries/${id}/edit`} className="btn btn-primary">
          ✎ Edit
        </Link>
        <button type="button" className="btn btn-secondary" onClick={() => setSharing(true)}>
          Share
        </button>
        <button type="button" className="btn btn-secondary" onClick={handleExport} disabled={exporting}>
          {exporting ? "Exporting…" : "Export PDF"}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setConfirmingDelete(true)}
        >
          Delete
        </button>
      </div>

      {confirmingDelete && (
        <ConfirmDialog
          title="Delete this entry?"
          description={`"${entry.title || "Untitled"}" will be permanently deleted. This can't be undone.`}
          confirmLabel={deleting ? "Deleting…" : "Delete forever"}
          cancelLabel="Keep it"
          danger
          onConfirm={handleDelete}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}

      {sharing && <ShareDialog entryId={entry.id} onClose={() => setSharing(false)} />}
    </AppLayout>
  );
}
