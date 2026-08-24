const syncCodeforces = require('./platforms/codeforces');
const syncLeetCode = require('./platforms/leetcode');
const syncGfg = require('./platforms/gfg');

const SYNC_FUNCTIONS = { codeforces: syncCodeforces, leetcode: syncLeetCode, gfg: syncGfg };
const VALID_PLATFORMS = Object.keys(SYNC_FUNCTIONS);

async function syncPlatform(user, platform) {
  const syncFn = SYNC_FUNCTIONS[platform];
  if (!syncFn) throw new Error(`Unknown platform: ${platform}`);

  const handle = user.platforms[platform]?.handle;
  if (!handle) throw new Error(`No handle set for ${platform}`);

  try {
    const stats = await syncFn(handle);
    user.platforms[platform] = {
      ...(user.platforms[platform].toObject?.() ?? user.platforms[platform]),
      handle, verified: true, ...stats, lastSyncedAt: new Date(), lastSyncError: null,
    };
    await user.save();
    return { ok: true };
  } catch (err) {
    user.platforms[platform] = {
      ...(user.platforms[platform].toObject?.() ?? user.platforms[platform]),
      handle, lastSyncedAt: new Date(), lastSyncError: err.message || 'Sync failed',
    };
    await user.save();
    return { ok: false, error: err.message || 'Sync failed' };
  }
}

module.exports = { syncPlatform, VALID_PLATFORMS };
