const repo = require('../db/applicationRepository');
const { STATUSES, RESPONSE_STATUSES } = require('../constants');
const { today, addDays } = require('../utils/dates');

// GET /api/stats — numbers for the dashboard cards.
function getStats(req, res) {
  // Start every status at 0 so the response always has all five keys,
  // even when there are no applications with that status yet.
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const { status, count } of repo.countByStatus()) byStatus[status] = count;

  const total = Object.values(byStatus).reduce((sum, n) => sum + n, 0);

  // Response rate = applications that got any reply / applications actually sent.
  // Wishlist items were never sent, so they would unfairly lower the rate.
  const sent = total - byStatus.Wishlist;
  const responses = RESPONSE_STATUSES.reduce((sum, s) => sum + byStatus[s], 0);
  const responseRate = sent === 0 ? 0 : Math.round((responses / sent) * 1000) / 10; // one decimal place

  const now = today();
  const upcomingFollowUps = repo.findFollowUpsBetween(now, addDays(now, 7));
  const overdueFollowUps = repo.findFollowUpsBefore(now);

  res.json({
    data: {
      total,
      byStatus,
      responseRate,
      upcomingFollowUps,
      overdueFollowUps,
    },
  });
}

module.exports = { getStats };
