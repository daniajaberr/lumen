// Single source of truth for the five moods — label, emoji, and color —
// shared by the mood picker, entry cards, calendar, and single entry page.
export const MOODS = [
  { value: "great", label: "Great", emoji: "😄", color: "#ffd9a8" },
  { value: "good", label: "Good", emoji: "🙂", color: "#ffe08a" },
  { value: "okay", label: "Okay", emoji: "😐", color: "#afd8e8" },
  { value: "low", label: "Low", emoji: "😔", color: "#c9b8e8" },
  { value: "awful", label: "Awful", emoji: "😣", color: "#f3b6c2" },
];

export function getMood(value) {
  return MOODS.find((mood) => mood.value === value) || null;
}
