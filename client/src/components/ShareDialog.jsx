import { useEffect, useState } from "react";
import { get, post, del } from "../api/client";
import "./ShareDialog.css";

export default function ShareDialog({ entryId, onClose }) {
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    get(`/entries/${entryId}/share`)
      .then((data) => setToken(data.token))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [entryId]);

  const shareUrl = token ? `${window.location.origin}/share/${token}` : null;

  async function handleCreate() {
    setBusy(true);
    setError(null);
    try {
      const data = await post(`/entries/${entryId}/share`);
      setToken(data.token);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke() {
    setBusy(true);
    setError(null);
    try {
      await del(`/entries/${entryId}/share`);
      setToken(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="confirm-overlay" role="dialog" aria-modal="true">
      <div className="confirm-dialog share-dialog">
        <h2>Share this entry</h2>

        {error && <p className="banner-error">⚠ {error}</p>}

        {loading && <p className="entries-loading">Loading…</p>}

        {!loading && !token && (
          <>
            <p>
              Anyone with the link can view a read-only copy of this entry —
              no account needed. You can revoke it anytime.
            </p>
            <button type="button" className="btn btn-primary" onClick={handleCreate} disabled={busy}>
              {busy ? "Creating…" : "Create share link"}
            </button>
          </>
        )}

        {!loading && token && (
          <>
            <p>Anyone with this link can view a read-only copy of this entry.</p>
            <div className="share-dialog-link">
              <input type="text" readOnly value={shareUrl} />
              <button type="button" className="btn btn-secondary" onClick={handleCopy}>
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
            <button
              type="button"
              className="btn btn-danger share-dialog-revoke"
              onClick={handleRevoke}
              disabled={busy}
            >
              {busy ? "Revoking…" : "Revoke link"}
            </button>
          </>
        )}

        <div className="confirm-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
