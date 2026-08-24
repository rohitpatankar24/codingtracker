const DIFFICULTY_WEIGHTS = { easy: 1, medium: 3, hard: 5 };

function computeWeightedScore(breakdown) {
  return (
    (breakdown.easy || 0) * DIFFICULTY_WEIGHTS.easy +
    (breakdown.medium || 0) * DIFFICULTY_WEIGHTS.medium +
    (breakdown.hard || 0) * DIFFICULTY_WEIGHTS.hard
  );
}

module.exports = { DIFFICULTY_WEIGHTS, computeWeightedScore };
