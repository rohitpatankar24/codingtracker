const CACHE_TTL_MS = 10 * 60 * 1000;
let cache = { data: null, fetchedAt: 0 };

async function fetchCodeforcesContests() {
  const res = await fetch('https://codeforces.com/api/contest.list?gym=false');
  const json = await res.json();
  if (json.status !== 'OK') throw new Error(json.comment || 'Codeforces contest list request failed');

  return json.result
    .filter((c) => c.phase === 'BEFORE')
    .map((c) => ({
      id: `codeforces-${c.id}`,
      platform: 'codeforces',
      name: c.name,
      url: `https://codeforces.com/contest/${c.id}`,
      startTime: new Date(c.startTimeSeconds * 1000).toISOString(),
      durationSeconds: c.durationSeconds,
    }));
}

async function fetchLeetCodeContests() {
  const res = await fetch('https://leetcode.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: `query topTwoContests { topTwoContests { title titleSlug startTime duration } }`,
      operationName: 'topTwoContests',
    }),
  });
  if (!res.ok) throw new Error(`LeetCode responded with ${res.status}`);

  const { data, errors } = await res.json();
  if (errors?.length) throw new Error(errors[0].message || 'LeetCode GraphQL query failed');

  return (data?.topTwoContests || []).map((c) => ({
    id: `leetcode-${c.titleSlug}`,
    platform: 'leetcode',
    name: c.title,
    url: `https://leetcode.com/contest/${c.titleSlug}`,
    startTime: new Date(c.startTime * 1000).toISOString(),
    durationSeconds: c.duration,
  }));
}

async function getUpcomingContests({ forceRefresh = false } = {}) {
  if (!forceRefresh && cache.data && Date.now() - cache.fetchedAt < CACHE_TTL_MS) {
    return cache.data;
  }

  const results = await Promise.allSettled([fetchCodeforcesContests(), fetchLeetCodeContests()]);
  const [cfResult, lcResult] = results;

  const contests = [
    ...(cfResult.status === 'fulfilled' ? cfResult.value : []),
    ...(lcResult.status === 'fulfilled' ? lcResult.value : []),
  ].sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

  const errors = [];
  if (cfResult.status === 'rejected') errors.push({ platform: 'codeforces', error: cfResult.reason.message });
  if (lcResult.status === 'rejected') errors.push({ platform: 'leetcode', error: lcResult.reason.message });

  const data = { contests, errors };
  cache = { data, fetchedAt: Date.now() };
  return data;
}

module.exports = { getUpcomingContests };
