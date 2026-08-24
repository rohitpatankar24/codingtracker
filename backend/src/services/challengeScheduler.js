const Challenge = require('../models/Challenge');
const { checkCodeforcesSolved, checkLeetCodeSolved } = require('./challengeDetection');
const { parseProblemIdentifier } = require('../utils/parseProblemIdentifier');
const { computeWinner } = require('../utils/challengeRanking');

// Deliberately sequential with a pause between checks, same reasoning as
// the platform-stats scheduler: Codeforces' ~5 req/sec limit and
// LeetCode's unofficial endpoint both do better with polite, spaced-out
// polling than a burst of parallel requests — especially since this loop
// runs far more often (every 20s) than the once-per-6-hours stats sync.
const DELAY_BETWEEN_CHECKS_MS = 1500;
const POLL_INTERVAL_MS = 20 * 1000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Core loop, factored out from the setInterval wiring so it's testable
// with fake data instead of a real database and real network calls.
//
// IMPORTANT: `challenge.participants[].user` is expected to already be
// populated with at least `platforms` before this runs — Mongoose array
// subdocuments can't be populated ad-hoc mid-loop the way a top-level
// document can, so the caller (startChallengeScheduler, or a test) is
// responsible for populating it upfront.
async function pollOnce({ findOpenChallenges, checkCf = checkCodeforcesSolved, checkLc = checkLeetCodeSolved, broadcast } = {}) {
  const loadChallenges = findOpenChallenges || (() => Challenge.find({ status: 'open' }));
  const challenges = await loadChallenges();

  let detections = 0;
  let autoClosed = 0;

  for (const challenge of challenges) {
    // Auto-close first — no point polling for solves on a challenge whose
    // time is already up.
    if (challenge.isExpired()) {
      challenge.participants.forEach((entry) => {
        if (entry.status === 'pending' || entry.status === 'solved_awaiting_code') {
          entry.status = 'timed_out';
        }
      });
      challenge.status = 'closed';
      challenge.closedAt = new Date();
      challenge.winner = computeWinner(challenge.participants);
      // eslint-disable-next-line no-await-in-loop
      await challenge.save();
      autoClosed += 1;
      if (broadcast) broadcast(challenge);
      continue;
    }

    const identifier = parseProblemIdentifier(challenge.problem);
    if (!identifier) continue; // gfg, or an unparseable link — nothing to poll

    const pendingParticipants = challenge.participants.filter((entry) => entry.status === 'pending');
    if (pendingParticipants.length === 0) continue;

    let challengeChanged = false;

    for (const participant of pendingParticipants) {
      const handle =
        identifier.platform === 'codeforces'
          ? participant.user?.platforms?.codeforces?.handle
          : participant.user?.platforms?.leetcode?.handle;

      if (!handle) continue; // hasn't connected the relevant platform — can't be polled

      try {
        // eslint-disable-next-line no-await-in-loop
        const solvedAtMs =
          identifier.platform === 'codeforces'
            ? await checkCf(handle, identifier, participant.startedAt.getTime())
            : await checkLc(handle, identifier, participant.startedAt.getTime());

        if (solvedAtMs) {
          participant.status = 'solved_awaiting_code';
          participant.solvedAt = new Date(solvedAtMs);
          participant.timeTakenSeconds = Math.max(0, (solvedAtMs - participant.startedAt.getTime()) / 1000);
          challengeChanged = true;
          detections += 1;
        }
      } catch (err) {
        // A transient API hiccup for one participant shouldn't stop the
        // rest of the poll loop from running.
        console.error(`[challenge-poll] check failed for ${handle} on ${identifier.platform}:`, err.message);
      }

      // eslint-disable-next-line no-await-in-loop
      await sleep(DELAY_BETWEEN_CHECKS_MS);
    }

    if (challengeChanged) {
      // eslint-disable-next-line no-await-in-loop
      await challenge.save();
      if (broadcast) broadcast(challenge);
    }
  }

  return { challengesChecked: challenges.length, detections, autoClosed };
}

function startChallengeScheduler(io) {
  // Deferred require avoids a require-cycle: challenge.controller.js does
  // not import this scheduler module, but importing toClientJSON at the
  // top of this file alongside the controller's own requires (Challenge,
  // Group, Message) is more fragile to load-order than resolving it lazily
  // right when it's actually needed, inside the interval callback.
  const { toClientJSON } = require('../controllers/challenge.controller');

  setInterval(async () => {
    try {
      const summary = await pollOnce({
        findOpenChallenges: () => Challenge.find({ status: 'open' }).populate('participants.user', 'platforms'),
        broadcast: (challenge) => {
          if (io) {
            io.to(`group:${challenge.group}`).emit('challenge:update', toClientJSON(challenge));
          }
        },
      });
      if (summary.detections > 0 || summary.autoClosed > 0) {
        console.log(
          `[challenge-poll] checked ${summary.challengesChecked} open challenge(s): ` +
            `${summary.detections} solve(s) detected, ${summary.autoClosed} auto-closed`
        );
      }
    } catch (err) {
      console.error('[challenge-poll] run failed:', err.message);
    }
  }, POLL_INTERVAL_MS);

  console.log(`[challenge-poll] started, polling every ${POLL_INTERVAL_MS / 1000}s`);
}

module.exports = { startChallengeScheduler, pollOnce };
