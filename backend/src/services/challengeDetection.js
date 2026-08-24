// Returns the earliest "Accepted" timestamp (ms since epoch) for the given
// problem, submitted after `sinceMs`, or null if nothing qualifying is
// found yet. Never throws on a "not found yet" case — that's the normal,
// expected state while someone is still working on the problem.

async function checkCodeforcesSolved(handle, { contestId, index }, sinceMs) {
  const res = await fetch(
    `https://codeforces.com/api/user.status?handle=${encodeURIComponent(handle)}&from=1&count=50`
  );
  const json = await res.json();
  if (json.status !== 'OK') {
    throw new Error(json.comment || 'Codeforces user.status request failed');
  }

  const matches = json.result.filter(
    (s) =>
      s.verdict === 'OK' &&
      s.problem.contestId === contestId &&
      s.problem.index === index &&
      s.creationTimeSeconds * 1000 > sinceMs
  );
  if (matches.length === 0) return null;

  const earliest = matches.reduce((min, s) => Math.min(min, s.creationTimeSeconds * 1000), Infinity);
  return earliest;
}

async function checkLeetCodeSolved(handle, { titleSlug }, sinceMs) {
  const res = await fetch('https://leetcode.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Referer: `https://leetcode.com/${handle}/` },
    body: JSON.stringify({
      query: `query recentAcSubmissions($username: String!, $limit: Int!) {
        recentAcSubmissionList(username: $username, limit: $limit) { titleSlug timestamp }
      }`,
      variables: { username: handle, limit: 20 },
    }),
  });

  if (!res.ok) {
    throw new Error(`LeetCode responded with ${res.status}`);
  }
  const { data, errors } = await res.json();
  if (errors?.length) {
    throw new Error(errors[0].message || 'LeetCode GraphQL query failed');
  }

  // The endpoint only ever returns the last ~20 accepted submissions, so a
  // very active solver could push a match off the list before we poll it —
  // an accepted, but inherent, limitation of this unofficial endpoint.
  const matches = (data?.recentAcSubmissionList || []).filter(
    (s) => s.titleSlug === titleSlug && Number(s.timestamp) * 1000 > sinceMs
  );
  if (matches.length === 0) return null;

  const earliest = matches.reduce((min, s) => Math.min(min, Number(s.timestamp) * 1000), Infinity);
  return earliest;
}

module.exports = { checkCodeforcesSolved, checkLeetCodeSolved };
