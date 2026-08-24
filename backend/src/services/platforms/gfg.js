// GeeksforGeeks has no official API, and as of a site redesign, its
// profile page is now a client-rendered Next.js app — the solved-problem
// stats are no longer present as scrapeable plain text in the initial HTML
// response at all (confirmed: what comes back is dominated by Next.js's
// internal hydration payload, not visible page content). Reverse-engineering
// GfG's own internal endpoint isn't practical without an actual browser to
// inspect live network traffic, so this uses a community-run proxy
// (gfg-stats.tashif.codes) that already solved this exact problem for its
// own users.
//
// This is a deliberate, accepted tradeoff: it swaps "GfG might change their
// page again" for "GfG might change their page again, OR this third-party
// hobby project might go offline/change/rate-limit us" — genuinely the
// most fragile of the three platform syncs, by a wide margin, and worth
// re-evaluating if this proxy ever becomes unreliable.
const GFG_STATS_PROXY = 'https://gfg-stats.tashif.codes';

async function syncGfg(handle) {
  const res = await fetch(`${GFG_STATS_PROXY}/${encodeURIComponent(handle)}`);
  const body = await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 404) {
      throw new Error('GeeksforGeeks handle not found');
    }
    // The proxy documents a { error, message, status_code, endpoint }
    // shape for failures (e.g. 503 when it can't reach GfG itself,
    // 504 on timeout) — surface its message when present rather than a
    // generic "responded with 503", since its message is usually more
    // specific about what actually went wrong upstream.
    const message = body?.message || `GfG stats proxy responded with ${res.status}`;
    throw new Error(message);
  }

  if (!body || typeof body.totalProblemsSolved !== 'number') {
    throw new Error('GfG stats proxy returned an unexpected response shape');
  }

  return {
    totalSolved: body.totalProblemsSolved,
    easySolved: body.Easy ?? 0,
    mediumSolved: body.Medium ?? 0,
    hardSolved: body.Hard ?? 0,
    rating: null,
  };
}

module.exports = syncGfg;
