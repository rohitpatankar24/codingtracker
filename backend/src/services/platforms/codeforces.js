const EASY_MAX_RATING = 1200;
const MEDIUM_MAX_RATING = 1900;

async function syncCodeforces(handle) {
  const infoRes = await fetch(`https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`);
  const info = await infoRes.json();

  if (info.status !== 'OK') {
    throw new Error(info.comment || 'Codeforces handle not found');
  }
  const rating = info.result?.[0]?.rating ?? null;

  const statusRes = await fetch(
    `https://codeforces.com/api/user.status?handle=${encodeURIComponent(handle)}&from=1&count=10000`
  );
  const status = await statusRes.json();

  if (status.status !== 'OK') {
    throw new Error(status.comment || 'Could not fetch Codeforces submissions');
  }

  const solvedKeys = new Set();
  let easy = 0, medium = 0, hard = 0;

  for (const submission of status.result) {
    if (submission.verdict !== 'OK') continue;
    const problem = submission.problem;
    const key = `${problem.contestId ?? 'gym'}-${problem.index ?? problem.name}`;
    if (solvedKeys.has(key)) continue;
    solvedKeys.add(key);

    if (typeof problem.rating === 'number') {
      if (problem.rating < EASY_MAX_RATING) easy += 1;
      else if (problem.rating < MEDIUM_MAX_RATING) medium += 1;
      else hard += 1;
    }
  }

  return { totalSolved: solvedKeys.size, easySolved: easy, mediumSolved: medium, hardSolved: hard, rating };
}

module.exports = syncCodeforces;
