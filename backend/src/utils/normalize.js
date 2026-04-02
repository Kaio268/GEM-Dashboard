function createDailyMetricRecord({
  date,
  platform,
  websitePageViews = null,
  websiteUsers = null,
  websiteSessions = null,
  platformVisits = null,
  platformEngagements = null,
  followers = null,
  following = null,
  sourceMeta = {},
  lastSyncTime,
}) {
  return {
    id: `${platform}:${date}:daily_metric`,
    date,
    platform,
    recordType: "daily_metric",
    websitePageViews,
    websiteUsers,
    websiteSessions,
    platformVisits,
    platformEngagements,
    followers,
    following,
    totalTraffic: (websitePageViews || 0) + (platformVisits || 0),
    totalEngagements: platformEngagements || 0,
    sourceMeta,
    lastSyncTime,
  };
}

function createSnapshotRecord({
  date,
  platform,
  followers = null,
  following = null,
  sourceMeta = {},
  lastSyncTime,
}) {
  return {
    id: `${platform}:${date}:snapshot`,
    date,
    platform,
    recordType: "snapshot",
    websitePageViews: null,
    websiteUsers: null,
    websiteSessions: null,
    platformVisits: null,
    platformEngagements: null,
    followers,
    following,
    totalTraffic: null,
    totalEngagements: null,
    sourceMeta,
    lastSyncTime,
  };
}

module.exports = {
  createDailyMetricRecord,
  createSnapshotRecord,
};
