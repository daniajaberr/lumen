import { getMood } from "../moods";
import "./MoodBadge.css";

export default function MoodBadge({ mood }) {
  const info = getMood(mood);
  if (!info) return null;

  return (
    <span className="mood-badge" style={{ "--mood-color": info.color }}>
      <span className="mood-badge-emoji">{info.emoji}</span> Felt {info.label.toLowerCase()}
    </span>
  );
}
