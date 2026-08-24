const cron = require('node-cron');
const User = require('../models/User');
const { syncPlatform, VALID_PLATFORMS } = require('./platformSync');

const DELAY_BETWEEN_SYNCS_MS = 2000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runScheduledSync({ findUsers, sync = syncPlatform } = {}) {
  const loadUsers = findUsers || (() =>
    User.find({ $or: VALID_PLATFORMS.map((p) => ({ [`platforms.${p}.handle`]: { $ne: null } })) })
  );

  const users = await loadUsers();
  let succeeded = 0, failed = 0;

  for (const user of users) {
    for (const platform of VALID_PLATFORMS) {
      const handle = user.platforms?.[platform]?.handle;
      if (!handle) continue;
      const result = await sync(user, platform);
      if (result.ok) succeeded += 1; else failed += 1;
      await sleep(DELAY_BETWEEN_SYNCS_MS);
    }
  }

  return { usersChecked: users.length, succeeded, failed };
}

function startScheduledSync() {
  const DEFAULT_SCHEDULE = '0 */6 * * *';
  let schedule = process.env.SYNC_CRON_SCHEDULE || DEFAULT_SCHEDULE;

  if (!cron.validate(schedule)) {
    console.error(`[scheduled-sync] SYNC_CRON_SCHEDULE "${schedule}" is not valid — falling back to default (${DEFAULT_SCHEDULE})`);
    schedule = DEFAULT_SCHEDULE;
  }

  cron.schedule(schedule, async () => {
    const startedAt = Date.now();
    try {
      const summary = await runScheduledSync();
      const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
      console.log(`[scheduled-sync] checked ${summary.usersChecked} user(s): ${summary.succeeded} succeeded, ${summary.failed} failed (${seconds}s)`);
    } catch (err) {
      console.error('[scheduled-sync] run failed:', err.message);
    }
  });

  console.log(`[scheduled-sync] registered with schedule "${schedule}"`);
}

module.exports = { startScheduledSync, runScheduledSync };
