const { rankOf } = require('../utils/complexityLadder');

// Only 'complete' participants (code submitted, complexity assigned) are
// eligible — someone who solved it but never got around to submitting
// their code has nothing to rank on, and is surfaced separately in the UI
// rather than silently excluded without explanation.
function rankParticipants(participants) {
  const eligible = participants.filter((entry) => entry.status === 'complete');

  const sorted = [...eligible].sort((a, b) => {
    const rankDiff = rankOf(a.complexity) - rankOf(b.complexity);
    if (rankDiff !== 0) return rankDiff;
    return (a.timeTakenSeconds ?? Infinity) - (b.timeTakenSeconds ?? Infinity);
  });

  return sorted;
}

function computeWinner(participants) {
  const ranked = rankParticipants(participants);
  return ranked.length > 0 ? ranked[0].user : null;
}

module.exports = { rankParticipants, computeWinner };
