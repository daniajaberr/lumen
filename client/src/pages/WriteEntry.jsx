import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import MoodPicker from "../components/MoodPicker";
import LocationPicker from "../components/LocationPicker";
import PhotoPicker from "../components/PhotoPicker";
import { get, post, put, del, postFormData } from "../api/client";
import { formatLongDate } from "../utils/date";
import "./WriteEntry.css";

export default function WriteEntry() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [mood, setMood] = useState(null);
  const [location, setLocation] = useState(null); // { latitude, longitude, locationName } | null
  const [existingPhotos, setExistingPhotos] = useState([]);
  const [pendingFiles, setPendingFiles] = useState([]);
  const [createdAt, setCreatedAt] = useState(new Date().toISOString());
  const [loading, setLoading] = useState(isEditing);
  const [bodyError, setBodyError] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEditing) return;

    get(`/entries/${id}`)
      .then((data) => {
        setTitle(data.entry.title || "");
        setBody(data.entry.body);
        setMood(data.entry.mood);
        setCreatedAt(data.entry.created_at);
        setExistingPhotos(data.entry.photos || []);
        if (data.entry.latitude != null && data.entry.longitude != null) {
          setLocation({
            latitude: parseFloat(data.entry.latitude),
            longitude: parseFloat(data.entry.longitude),
            locationName: data.entry.location_name || "",
          });
        }
      })
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false));
  }, [id, isEditing]);

  async function handleDeleteExistingPhoto(photoId) {
    try {
      await del(`/entries/${id}/photos/${photoId}`);
      setExistingPhotos((photos) => photos.filter((p) => p.id !== photoId));
    } catch (err) {
      setLoadError(err.message);
    }
  }

  async function uploadPendingPhotos(entryId) {
    if (pendingFiles.length === 0) return;
    const formData = new FormData();
    pendingFiles.forEach((file) => formData.append("photos", file));
    await postFormData(`/entries/${entryId}/photos`, formData);
  }

  async function handleSave() {
    if (body.trim() === "") {
      setBodyError("Write something before saving");
      return;
    }
    setBodyError(null);
    setSaving(true);

    const payload = {
      title,
      body,
      mood,
      latitude: location?.latitude ?? null,
      longitude: location?.longitude ?? null,
      location_name: location?.locationName || null,
    };

    try {
      if (isEditing) {
        await put(`/entries/${id}`, payload);
        await uploadPendingPhotos(id);
        navigate(`/entries/${id}`);
      } else {
        const data = await post("/entries", payload);
        await uploadPendingPhotos(data.entry.id);
        navigate(`/entries/${data.entry.id}`);
      }
    } catch (err) {
      setLoadError(err.message);
      setSaving(false);
    }
  }

  function handleCancel() {
    navigate(isEditing ? `/entries/${id}` : "/entries");
  }

  if (loading) {
    return (
      <AppLayout>
        <p className="entries-loading">Loading…</p>
      </AppLayout>
    );
  }

  if (loadError && isEditing && !title && !body) {
    return (
      <AppLayout>
        <p className="banner-error">⚠ {loadError}</p>
        <Link to="/entries" className="btn btn-secondary">
          Back to entries
        </Link>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="write-header">
        <h1>{isEditing ? "Edit entry" : "New entry"}</h1>
        <div className="write-header-actions">
          <button type="button" className="btn btn-secondary" onClick={handleCancel}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? "Saving…" : "Save entry"}
          </button>
        </div>
      </div>

      {loadError && <p className="banner-error">⚠ {loadError}</p>}

      <div className="write-card">
        <p className="write-date">
          {isEditing ? "Written " : ""}
          {formatLongDate(createdAt)}
        </p>

        <input
          type="text"
          className="write-title"
          placeholder="Give it a title (optional)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <MoodPicker value={mood} onChange={setMood} />

        <LocationPicker
          latitude={location?.latitude ?? null}
          longitude={location?.longitude ?? null}
          locationName={location?.locationName ?? ""}
          onChange={setLocation}
        />

        <PhotoPicker
          entryId={id}
          existingPhotos={existingPhotos}
          pendingFiles={pendingFiles}
          onPendingFilesChange={setPendingFiles}
          onDeleteExisting={handleDeleteExistingPhoto}
        />

        <textarea
          className={`write-body ${bodyError ? "write-body-error" : ""}`}
          placeholder="What's on your mind? Start anywhere — one line is enough."
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            if (bodyError) setBodyError(null);
          }}
          rows={12}
        />
        {bodyError && <p className="field-error">⚠ {bodyError}</p>}
      </div>
    </AppLayout>
  );
}
