import { useRef } from "react";
import { photoUrl } from "../api/client";
import "./PhotoPicker.css";

const MAX_PHOTOS = 5;

export default function PhotoPicker({
  entryId,
  existingPhotos,
  pendingFiles,
  onPendingFilesChange,
  onDeleteExisting,
}) {
  const inputRef = useRef(null);
  const totalCount = existingPhotos.length + pendingFiles.length;

  function handleFilesSelected(e) {
    const files = Array.from(e.target.files || []);
    const room = MAX_PHOTOS - totalCount;
    onPendingFilesChange([...pendingFiles, ...files.slice(0, room)]);
    e.target.value = "";
  }

  function removePendingFile(index) {
    onPendingFilesChange(pendingFiles.filter((_, i) => i !== index));
  }

  return (
    <div className="photo-picker">
      <p className="photo-picker-label">📷 Photos</p>

      <div className="photo-picker-grid">
        {existingPhotos.map((photo) => (
          <div key={photo.id} className="photo-picker-thumb">
            <img src={photoUrl(entryId, photo.id)} alt="" />
            <button
              type="button"
              className="photo-picker-remove"
              onClick={() => onDeleteExisting(photo.id)}
              aria-label="Remove photo"
            >
              ✕
            </button>
          </div>
        ))}

        {pendingFiles.map((file, i) => (
          <div key={i} className="photo-picker-thumb">
            <img src={URL.createObjectURL(file)} alt="" />
            <button
              type="button"
              className="photo-picker-remove"
              onClick={() => removePendingFile(i)}
              aria-label="Remove photo"
            >
              ✕
            </button>
          </div>
        ))}

        {totalCount < MAX_PHOTOS && (
          <button
            type="button"
            className="photo-picker-add"
            onClick={() => inputRef.current?.click()}
          >
            + Add
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={handleFilesSelected}
      />
      <p className="photo-picker-hint">Up to {MAX_PHOTOS} photos, JPEG/PNG/WEBP, 5MB each.</p>
    </div>
  );
}
