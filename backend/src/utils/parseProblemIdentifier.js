// Challenges store the problem the same way pins/solutions already do
// ({ platform, title, url, difficulty }) — this pulls out the bits each
// platform's submission-polling API actually needs from that URL, so we
// don't need a second, differently-shaped "problem identifier" field.

function parseCodeforcesUrl(url) {
  // Two distinct URL shapes Codeforces uses:
  //   codeforces.com/contest/<id>/problem/<index>
  //   codeforces.com/gym/<id>/problem/<index>
  //   codeforces.com/problemset/problem/<id>/<index>   (no second "/problem/")
  const contestOrGym = url.match(/codeforces\.com\/(?:contest|gym)\/(\d+)\/problem\/(\w+)/i);
  if (contestOrGym) return { contestId: Number(contestOrGym[1]), index: contestOrGym[2].toUpperCase() };

  const problemset = url.match(/codeforces\.com\/problemset\/problem\/(\d+)\/(\w+)/i);
  if (problemset) return { contestId: Number(problemset[1]), index: problemset[2].toUpperCase() };

  return null;
}

function parseLeetCodeUrl(url) {
  const match = url.match(/leetcode\.com\/problems\/([a-z0-9-]+)/i);
  if (!match) return null;
  return { titleSlug: match[1] };
}

function parseProblemIdentifier(problem) {
  if (problem.platform === 'codeforces') {
    const parsed = parseCodeforcesUrl(problem.url);
    return parsed ? { platform: 'codeforces', ...parsed } : null;
  }
  if (problem.platform === 'leetcode') {
    const parsed = parseLeetCodeUrl(problem.url);
    return parsed ? { platform: 'leetcode', ...parsed } : null;
  }
  return null; // gfg (and anything unrecognized) has no pollable identifier
}

module.exports = { parseProblemIdentifier, parseCodeforcesUrl, parseLeetCodeUrl };
