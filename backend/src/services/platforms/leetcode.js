const QUERY = `
  query getUserProfile($username: String!) {
    matchedUser(username: $username) {
      username
      submitStats: submitStatsGlobal { acSubmissionNum { difficulty count } }
    }
  }
`;

async function syncLeetCode(handle) {
  const res = await fetch('https://leetcode.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Referer: `https://leetcode.com/${handle}/` },
    body: JSON.stringify({ query: QUERY, variables: { username: handle } }),
  });

  if (!res.ok) throw new Error(`LeetCode responded with ${res.status}`);

  const { data, errors } = await res.json();
  if (errors?.length) throw new Error(errors[0].message || 'LeetCode GraphQL query failed');
  if (!data?.matchedUser) throw new Error('LeetCode handle not found');

  const counts = {};
  for (const entry of data.matchedUser.submitStats.acSubmissionNum) {
    counts[entry.difficulty] = entry.count;
  }

  return {
    totalSolved: counts.All ?? 0,
    easySolved: counts.Easy ?? 0,
    mediumSolved: counts.Medium ?? 0,
    hardSolved: counts.Hard ?? 0,
    rating: null,
  };
}

module.exports = syncLeetCode;
