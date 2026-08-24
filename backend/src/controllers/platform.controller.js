const { syncPlatform, VALID_PLATFORMS } = require('../services/platformSync');

function assertValidPlatform(platform) {
  if (!VALID_PLATFORMS.includes(platform)) {
    const err = new Error(`Unsupported platform: ${platform}`);
    err.status = 400;
    throw err;
  }
}

async function connectPlatform(req, res) {
  const { platform } = req.params;
  assertValidPlatform(platform);

  const { handle } = req.body;
  if (!handle || !handle.trim()) {
    return res.status(400).json({ error: 'A handle is required' });
  }

  req.user.platforms[platform] = {
    ...(req.user.platforms[platform]?.toObject?.() ?? req.user.platforms[platform] ?? {}),
    handle: handle.trim(),
  };
  await req.user.save();

  const result = await syncPlatform(req.user, platform);

  res.json({ platforms: req.user.platforms, syncError: result.ok ? null : result.error });
}

async function resyncPlatform(req, res) {
  const { platform } = req.params;
  assertValidPlatform(platform);

  if (!req.user.platforms[platform]?.handle) {
    return res.status(400).json({ error: 'Connect a handle for this platform first' });
  }

  const result = await syncPlatform(req.user, platform);
  res.json({ platforms: req.user.platforms, syncError: result.ok ? null : result.error });
}

async function disconnectPlatform(req, res) {
  const { platform } = req.params;
  assertValidPlatform(platform);

  req.user.platforms[platform] = {
    handle: null, verified: false, totalSolved: null, easySolved: null,
    mediumSolved: null, hardSolved: null, rating: null, lastSyncedAt: null, lastSyncError: null,
  };
  await req.user.save();

  res.json({ platforms: req.user.platforms });
}

module.exports = { connectPlatform, resyncPlatform, disconnectPlatform };
