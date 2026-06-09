const {
  DAY_IN_MS,
  clampPositiveInteger,
  getBucket,
  getCurrentDateInTimeZone,
  getRelativeStartDate,
  getReportingTimeZone,
  toUtcDate,
} = require("./date");
const { PLATFORM_METADATA } = require("./platforms");

const EMPTY_ROW = {
  websitePageViews: 0,
  websiteUsers: 0,
  websiteSessions: 0,
  facebookVisits: 0,
  facebookEngagements: 0,
  instagramVisits: 0,
  instagramEngagements: 0,
  linkedinVisits: 0,
  linkedinEngagements: 0,
  xVisits: 0,
  xEngagements: 0,
  totalTraffic: 0,
  totalEngagements: 0,
};

function isDateString(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isTruthy(value) {
  return value === true || value === "true" || value === "1";
}

function getRangeFromRecords(records = []) {
  if (!records.length) {
    return {
      startDate: null,
      endDate: null,
    };
  }

  const sorted = [...records].sort((left, right) => left.date.localeCompare(right.date));

  return {
    startDate: sorted[0].date,
    endDate: sorted[sorted.length - 1].date,
  };
}

function hasSuccessfulSync(summary) {
  return Boolean(
    summary &&
      isDateString(summary.startDate) &&
      isDateString(summary.endDate) &&
      Array.isArray(summary.successes) &&
      summary.successes.length > 0,
  );
}

function getLatestSuccessfulSyncSummary(store = {}) {
  const summaries = [store.meta?.lastSyncSummary, ...(store.syncHistory || [])];
  return summaries.find(hasSuccessfulSync) || null;
}

function getAvailableDataRange(store = {}) {
  const latestSuccessfulSync = getLatestSuccessfulSyncSummary(store);
  const dailyRange = getRangeFromRecords(
    (store.records || []).filter((record) => record.recordType === "daily_metric"),
  );

  return {
    startDate: latestSuccessfulSync?.startDate || dailyRange.startDate || null,
    endDate: latestSuccessfulSync?.endDate || dailyRange.endDate || null,
  };
}

function resolveDateRange(query = {}) {
  if (isTruthy(query.allTime)) {
    return {
      startDate: null,
      endDate: null,
      days: null,
      allTime: true,
    };
  }

  const explicitStartDate = isDateString(query.startDate) ? query.startDate : null;
  const explicitEndDate = isDateString(query.endDate) ? query.endDate : null;

  if (explicitStartDate && explicitEndDate && explicitStartDate <= explicitEndDate) {
    const start = toUtcDate(explicitStartDate);
    const end = toUtcDate(explicitEndDate);
    const days = Math.max(1, Math.floor((end.getTime() - start.getTime()) / DAY_IN_MS) + 1);

    return {
      startDate: explicitStartDate,
      endDate: explicitEndDate,
      days,
      allTime: false,
    };
  }

  const endDate = getCurrentDateInTimeZone();
  const days = clampPositiveInteger(query.days, 120);
  const startDate = getRelativeStartDate(days, endDate);

  return {
    startDate,
    endDate,
    days,
    allTime: false,
  };
}

function parseDashboardOptions(query = {}) {
  const interval = ["day", "week", "month", "year"].includes(query.interval) ? query.interval : "week";
  const { startDate, endDate, days, allTime } = resolveDateRange(query);

  return { interval, days, startDate, endDate, allTime };
}

function getFilteredRecords(store, options = {}) {
  if (options.allTime) {
    return store.records;
  }

  const startDate = options.startDate || getRelativeStartDate(options.days || 120, options.endDate || getCurrentDateInTimeZone());
  const endDate = options.endDate || getCurrentDateInTimeZone();

  return store.records.filter((record) => record.date >= startDate && record.date <= endDate);
}

function aggregateTimeseries(store, options = {}) {
  const { interval = "week" } = options;
  const rows = new Map();
  const records = getFilteredRecords(store, options).filter((record) => record.recordType === "daily_metric");

  for (const record of records) {
    const bucket = getBucket(record.date, interval);

    if (!rows.has(bucket.key)) {
      rows.set(bucket.key, {
        date: bucket.key,
        label: bucket.label,
        interval,
        startDate: bucket.startDate,
        endDate: bucket.endDate,
        ...EMPTY_ROW,
      });
    }

    const row = rows.get(bucket.key);

    if (record.platform === "ga4") {
      row.websitePageViews += record.websitePageViews || 0;
      row.websiteUsers += record.websiteUsers || 0;
      row.websiteSessions += record.websiteSessions || 0;
    }

    if (record.platform === "facebook") {
      row.facebookVisits += record.platformVisits || 0;
      row.facebookEngagements += record.platformEngagements || 0;
    }

    if (record.platform === "instagram") {
      row.instagramVisits += record.platformVisits || 0;
      row.instagramEngagements += record.platformEngagements || 0;
    }

    if (record.platform === "linkedin") {
      row.linkedinVisits += record.platformVisits || 0;
      row.linkedinEngagements += record.platformEngagements || 0;
    }

    if (record.platform === "x") {
      row.xVisits += record.platformVisits || 0;
      row.xEngagements += record.platformEngagements || 0;
    }

    row.totalTraffic =
      row.websitePageViews +
      row.facebookVisits +
      row.instagramVisits +
      row.linkedinVisits +
      row.xVisits;
    row.totalEngagements =
      row.facebookEngagements +
      row.instagramEngagements +
      row.linkedinEngagements +
      row.xEngagements;
  }

  return Array.from(rows.values()).sort((left, right) => left.date.localeCompare(right.date));
}

function getLatestSnapshot(records, platformId) {
  const snapshots = records
    .filter((record) => record.platform === platformId && record.recordType === "snapshot")
    .sort((left, right) => right.date.localeCompare(left.date));

  return snapshots[0] || null;
}

function aggregateFollowerHistory(store, options = {}) {
  const { interval = "month" } = options;
  const rows = new Map();
  const records = getFilteredRecords(store, options).filter((record) => record.recordType === "snapshot");

  for (const record of records) {
    const bucket = getBucket(record.date, interval);

    if (!rows.has(bucket.key)) {
      rows.set(bucket.key, {
        date: bucket.key,
        label: bucket.label,
        facebookFollowers: null,
        facebookFollowing: null,
        instagramFollowers: null,
        instagramFollowing: null,
        linkedinFollowers: null,
        linkedinFollowing: null,
        xFollowers: null,
        xFollowing: null,
      });
    }

    const row = rows.get(bucket.key);
    const followersKey = `${record.platform}Followers`;
    const followingKey = `${record.platform}Following`;

    if (Object.prototype.hasOwnProperty.call(row, followersKey)) {
      row[followersKey] = record.followers;
    }

    if (Object.prototype.hasOwnProperty.call(row, followingKey)) {
      row[followingKey] = record.following;
    }
  }

  return Array.from(rows.values()).sort((left, right) => left.date.localeCompare(right.date));
}

function calculateChange(currentValue, previousValue) {
  if (previousValue === 0 || previousValue === null || previousValue === undefined) {
    return null;
  }

  return ((currentValue - previousValue) / previousValue) * 100;
}

function buildPlatformSummaries(store, options = {}) {
  const rows = aggregateTimeseries(store, options);
  const filteredRecords = getFilteredRecords(store, options);

  return Object.values(store.platformStates)
    .sort((left, right) => {
      const leftIndex = Object.keys(PLATFORM_METADATA).indexOf(left.id);
      const rightIndex = Object.keys(PLATFORM_METADATA).indexOf(right.id);
      return leftIndex - rightIndex;
    })
    .map((platform) => {
      const snapshot = getLatestSnapshot(filteredRecords, platform.id) || getLatestSnapshot(store.records, platform.id);

      let traffic = 0;
      let engagements = 0;

      for (const row of rows) {
        if (platform.id === "ga4") {
          traffic += row.websitePageViews;
        }

        if (platform.id === "facebook") {
          traffic += row.facebookVisits;
          engagements += row.facebookEngagements;
        }

        if (platform.id === "instagram") {
          traffic += row.instagramVisits;
          engagements += row.instagramEngagements;
        }

        if (platform.id === "linkedin") {
          traffic += row.linkedinVisits;
          engagements += row.linkedinEngagements;
        }

        if (platform.id === "x") {
          traffic += row.xVisits;
          engagements += row.xEngagements;
        }
      }

      return {
        ...platform,
        windowTraffic: traffic,
        windowEngagements: engagements,
        followers: snapshot?.followers ?? null,
        following: snapshot?.following ?? null,
        snapshotDate: snapshot?.date ?? null,
      };
    });
}

function buildSummary(store, options = {}) {
  const rows = aggregateTimeseries(store, options);
  const current = rows[rows.length - 1] || null;
  const previous = rows[rows.length - 2] || null;
  const platforms = buildPlatformSummaries(store, options);

  return {
    current,
    previous,
    changes: current && previous
      ? {
          totalTraffic: calculateChange(current.totalTraffic, previous.totalTraffic),
          totalEngagements: calculateChange(current.totalEngagements, previous.totalEngagements),
          websitePageViews: calculateChange(current.websitePageViews, previous.websitePageViews),
          websiteUsers: calculateChange(current.websiteUsers, previous.websiteUsers),
        }
      : null,
    windowTotals: rows.reduce(
      (totals, row) => {
        totals.totalTraffic += row.totalTraffic;
        totals.totalEngagements += row.totalEngagements;
        totals.websitePageViews += row.websitePageViews;
        totals.websiteUsers += row.websiteUsers;
        totals.websiteSessions += row.websiteSessions;
        return totals;
      },
      {
        totalTraffic: 0,
        totalEngagements: 0,
        websitePageViews: 0,
        websiteUsers: 0,
        websiteSessions: 0,
      },
    ),
    totalFollowers: platforms.reduce((sum, platform) => sum + (platform.followers || 0), 0),
  };
}

function buildStatus(store) {
  const livePlatforms = Object.values(store.platformStates).filter(
    (platform) => platform.availability === "live",
  );
  const connectedCount = livePlatforms.filter((platform) => platform.status === "connected").length;
  const errorCount = livePlatforms.filter((platform) => platform.status === "sync_error").length;
  const needsConfigurationCount = livePlatforms.filter(
    (platform) => platform.status === "needs_configuration",
  ).length;

  let overallStatus = "unconfigured";

  if (connectedCount > 0 && errorCount === 0) {
    overallStatus = "healthy";
  } else if (connectedCount > 0 || errorCount > 0) {
    overallStatus = "partial";
  } else if (needsConfigurationCount === 0) {
    overallStatus = "idle";
  }

  return {
    overallStatus,
    lastAttemptedSync: store.meta.lastAttemptedSync,
    lastSuccessfulSync: store.meta.lastSuccessfulSync,
    metaTokenExpiresAt: process.env.META_TOKEN_EXPIRES_AT || null,
    reportingTimeZone: getReportingTimeZone(),
    syncWindowDays: store.meta.syncWindowDays,
    lastSyncSummary: store.meta.lastSyncSummary,
    availableDataRange: getAvailableDataRange(store),
    platforms: Object.values(store.platformStates),
    schedule: {
      cron: process.env.SYNC_CRON || "0 */6 * * *",
      autoSyncOnStart: process.env.SYNC_ON_START !== "false",
    },
  };
}

function buildDashboardPayload(store, options = {}) {
  const filteredRecords = getFilteredRecords(store, options);
  const filteredRange = getRangeFromRecords(filteredRecords);
  const availableDataRange = getAvailableDataRange(store);
  const timeseries = aggregateTimeseries(store, options);
  const platforms = buildPlatformSummaries(store, options);
  const summary = buildSummary(store, options);
  const followersHistory = aggregateFollowerHistory(store, {
    interval: options.interval === "day" ? "week" : options.interval,
    days: Math.max(options.days || 120, 180),
    startDate: options.startDate,
    endDate: options.endDate,
    allTime: options.allTime,
  });

  return {
    meta: {
      interval: options.interval || "week",
      days: options.days || 120,
      startDate: options.startDate || filteredRange.startDate || null,
      endDate: options.endDate || filteredRange.endDate || null,
      allTime: Boolean(options.allTime),
      lastSuccessfulSync: store.meta.lastSuccessfulSync,
      lastAttemptedSync: store.meta.lastAttemptedSync,
      generatedAt: new Date().toISOString(),
      hasData: timeseries.length > 0,
      reportingTimeZone: getReportingTimeZone(),
      syncWindowDays: store.meta.syncWindowDays,
      availableDataRange,
    },
    summary,
    timeseries,
    table: timeseries,
    platforms,
    followers: {
      totalFollowers: summary.totalFollowers,
      platforms: platforms.map((platform) => ({
        id: platform.id,
        label: platform.label,
        dashboardLabel: platform.dashboardLabel,
        followers: platform.followers,
        following: platform.following,
        status: platform.status,
        availability: platform.availability,
        accent: platform.accent,
        note: platform.note,
      })),
      history: followersHistory,
    },
    trafficSources: store.trafficSources || [],
    status: buildStatus(store),
  };
}

module.exports = {
  aggregateFollowerHistory,
  aggregateTimeseries,
  buildDashboardPayload,
  buildPlatformSummaries,
  buildStatus,
  buildSummary,
  parseDashboardOptions,
};
