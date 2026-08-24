// Ordered best-to-worst. A submission's rank is its index here — lower is
// better. Kept as a fixed, closed list (rather than accepting any string
// Gemini might return) so two submissions are always comparable; an
// open-ended answer like "O(n^2 log n)" would break the ordering.
const COMPLEXITY_LADDER = [
  'O(1)',
  'O(log n)',
  'O(sqrt n)',
  'O(n)',
  'O(n log n)',
  'O(n^2)',
  'O(n^3)',
  'O(2^n)',
  'O(n!)',
];

function rankOf(complexity) {
  const idx = COMPLEXITY_LADDER.indexOf(complexity);
  // Unrecognized/unassigned complexity sorts after everything real, rather
  // than crashing a comparison or silently sorting first as if it were best.
  return idx === -1 ? COMPLEXITY_LADDER.length : idx;
}

module.exports = { COMPLEXITY_LADDER, rankOf };
