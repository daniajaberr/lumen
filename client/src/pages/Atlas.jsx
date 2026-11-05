import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import AppLayout from "../components/AppLayout";
import { get } from "../api/client";
import { formatShortDate } from "../utils/date";
import "./Atlas.css";

const WORLD_CENTER = [20, 0];
const WORLD_ZOOM = 2;

export default function Atlas() {
  const [entries, setEntries] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    get("/entries")
      .then((data) => setEntries(data.entries.filter((e) => e.latitude != null)))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <AppLayout>
      <h1 className="atlas-title">Atlas</h1>
      <p className="atlas-subtitle">Every entry you've tagged with a place.</p>

      {error && <p className="banner-error">⚠ {error}</p>}

      {entries && entries.length === 0 && (
        <p className="atlas-empty">
          No located entries yet — add a location next time you write to see
          it show up here.
        </p>
      )}

      {entries && entries.length > 0 && (
        <div className="atlas-map">
          <MapContainer center={WORLD_CENTER} zoom={WORLD_ZOOM} style={{ height: "100%", width: "100%" }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {entries.map((entry) => (
              <Marker key={entry.id} position={[parseFloat(entry.latitude), parseFloat(entry.longitude)]}>
                <Popup>
                  <strong>{entry.title || "Untitled"}</strong>
                  <br />
                  {entry.location_name && <>{entry.location_name}<br /></>}
                  {formatShortDate(entry.created_at)}
                  <br />
                  <Link to={`/entries/${entry.id}`}>View entry →</Link>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      )}
    </AppLayout>
  );
}
