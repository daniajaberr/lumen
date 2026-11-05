import { useState } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import "./LocationPicker.css";

const DEFAULT_CENTER = [20, 0];
const DEFAULT_ZOOM = 2;
const PICKED_ZOOM = 12;

function ClickToPlacePin({ onPick }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function LocationPicker({ latitude, longitude, locationName, onChange }) {
  const [open, setOpen] = useState(Boolean(latitude && longitude));
  const hasPin = latitude != null && longitude != null;

  function handlePick(lat, lng) {
    onChange({ latitude: lat, longitude: lng, locationName });
  }

  function handleUseCurrentLocation() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((position) => {
      handlePick(position.coords.latitude, position.coords.longitude);
    });
  }

  function handleRemove() {
    onChange(null);
    setOpen(false);
  }

  if (!open) {
    return (
      <button type="button" className="location-picker-toggle" onClick={() => setOpen(true)}>
        📍 Add location
      </button>
    );
  }

  return (
    <div className="location-picker">
      <div className="location-picker-header">
        <p className="location-picker-label">📍 Location</p>
        <button type="button" className="location-picker-remove" onClick={handleRemove}>
          Remove
        </button>
      </div>

      <input
        type="text"
        className="location-picker-name"
        placeholder="Name this place (optional)"
        value={locationName || ""}
        onChange={(e) => onChange({ latitude, longitude, locationName: e.target.value })}
      />

      <div className="location-picker-map">
        <MapContainer
          center={hasPin ? [latitude, longitude] : DEFAULT_CENTER}
          zoom={hasPin ? PICKED_ZOOM : DEFAULT_ZOOM}
          style={{ height: "220px", width: "100%", borderRadius: "12px" }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickToPlacePin onPick={handlePick} />
          {hasPin && <Marker position={[latitude, longitude]} />}
        </MapContainer>
      </div>

      <button type="button" className="location-picker-current" onClick={handleUseCurrentLocation}>
        Use my current location
      </button>
      <p className="location-picker-hint">Click anywhere on the map to drop a pin.</p>
    </div>
  );
}
