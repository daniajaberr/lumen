import { MapContainer, TileLayer, Marker } from "react-leaflet";
import "./MiniMap.css";

export default function MiniMap({ latitude, longitude, height = 180 }) {
  return (
    <div className="mini-map" style={{ height }}>
      <MapContainer
        center={[latitude, longitude]}
        zoom={12}
        style={{ height: "100%", width: "100%" }}
        dragging={false}
        scrollWheelZoom={false}
        doubleClickZoom={false}
        zoomControl={false}
        attributionControl={false}
      >
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Marker position={[latitude, longitude]} />
      </MapContainer>
    </div>
  );
}
