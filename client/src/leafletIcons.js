// Leaflet's default marker icon references image paths that don't survive
// bundling with Vite (the icon URLs end up pointing at the wrong place,
// so pins render as broken images). The standard fix is to import the
// icon assets directly and tell Leaflet to use them explicitly.
import L from "leaflet";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});
