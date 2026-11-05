// Server-side mirror of the five moods (used for validation and PDF
// rendering). Keep in sync with client/src/moods.js.
const MOODS = [
  { value: "great", label: "Great", emoji: "😄" },
  { value: "good", label: "Good", emoji: "🙂" },
  { value: "okay", label: "Okay", emoji: "😐" },
  { value: "low", label: "Low", emoji: "😔" },
  { value: "awful", label: "Awful", emoji: "😣" },
];

const MOOD_VALUES = MOODS.map((mood) => mood.value);

module.exports = { MOODS, MOOD_VALUES };
