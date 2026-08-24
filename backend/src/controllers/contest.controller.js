const { getUpcomingContests } = require('../services/contests');

async function listContests(req, res) {
  const forceRefresh = req.query.refresh === 'true';
  const data = await getUpcomingContests({ forceRefresh });
  res.json(data);
}

module.exports = { listContests };
