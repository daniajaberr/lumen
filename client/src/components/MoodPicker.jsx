import { MOODS } from "../moods";
import "./MoodPicker.css";

export default function MoodPicker({ value, onChange }) {
  return (
    <div className="mood-picker">
      <p className="mood-picker-label">How did it feel?</p>
      <div className="mood-picker-options">
        {MOODS.map((mood) => (
          <button
            key={mood.value}
            type="button"
            className={`mood-option ${value === mood.value ? "mood-option-selected" : ""}`}
            style={{ "--mood-color": mood.color }}
            onClick={() => onChange(value === mood.value ? null : mood.value)}
          >
            <span className="mood-option-emoji">{mood.emoji}</span>
            <span className="mood-option-label">{mood.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
