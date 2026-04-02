const axios = require("axios");
const { chunkDateRange, enumerateDates, formatDate } = require("../utils/date");
const { createDailyMetricRecord, createSnapshotRecord } = require("../utils/normalize");

const GRAPH_URL = "https://graph.facebook.com/v25.0";

function getConfig() {
  return {
    accessToken: process.env.META_PAGE_ACCESS_TOKEN,
    accountId: process.env.META_INSTAGRAM_BUSINESS_ACCOUNT_ID,
  };
}

function isConfigured(config) {
  return Boolean(config.accessToken);
}

async function graphGet(path, params) {
  const response = await axios.get(`${GRAPH_URL}${path}`, {
    params,
    timeout: 15000,
  });

  return response.data;
}

async function discoverAccountId(accessToken) {
  const data = await graphGet("/me", {
    fields: "instagram_business_account",
    access_token: accessToken,
  });

  return data.instagram_business_account?.id || null;
}

async function fetchProfile(accessToken, accountId) {
  return graphGet(`/${accountId}`, {
    fields: "id,username,followers_count,follows_count,media_count",
    access_token: accessToken,
  });
}

async function fetchReach(accessToken, accountId, startDate, endDate) {
  const chunks = chunkDateRange(startDate, endDate, 30);
  const values = [];

  for (const chunk of chunks) {
    const data = await graphGet(`/${accountId}/insights`, {
      metric: "reach",
      period: "day",
      since: chunk.startDate,
      until: chunk.endDate,
      access_token: accessToken,
    });

    const series = data.data?.[0]?.values || [];
    const dates = enumerateDates(chunk.startDate, chunk.endDate);

    for (let index = 0; index < dates.length; index += 1) {
      values.push({
        date: dates[index],
        value: Number(series[index]?.value || 0),
      });
    }
  }

  return values;
}

function extractInsightValue(payload) {
  const metric = payload.data?.[0];

  if (!metric) {
    return 0;
  }

  if (typeof metric.total_value === "number") {
    return Number(metric.total_value || 0);
  }

  if (typeof metric.total_value?.value === "number") {
    return Number(metric.total_value.value || 0);
  }

  if (typeof metric.values?.[0]?.value === "number") {
    return Number(metric.values[0].value || 0);
  }

  if (typeof metric.values?.[0]?.value?.value === "number") {
    return Number(metric.values[0].value.value || 0);
  }

  return 0;
}

async function fetchDailyTotalValueMetric(accessToken, accountId, metric, startDate, endDate) {
  const dates = enumerateDates(startDate, endDate);
  const values = [];
  const concurrency = 7;

  for (let index = 0; index < dates.length; index += concurrency) {
    const batch = dates.slice(index, index + concurrency);
    const batchValues = await Promise.all(
      batch.map(async (date) => {
        const data = await graphGet(`/${accountId}/insights`, {
          metric,
          metric_type: "total_value",
          period: "day",
          since: date,
          until: date,
          access_token: accessToken,
        });

        return {
          date,
          value: extractInsightValue(data),
        };
      }),
    );

    values.push(...batchValues);
  }

  return values;
}

async function fetchAllMedia(accessToken, accountId) {
  const items = [];
  let nextUrl = `${GRAPH_URL}/${accountId}/media`;
  let params = {
    fields: "id,caption,timestamp,like_count,comments_count,media_type",
    limit: 100,
    access_token: accessToken,
  };

  while (nextUrl) {
    const response = await axios.get(nextUrl, {
      params,
      timeout: 15000,
    });

    const payload = response.data;
    items.push(...(payload.data || []));
    nextUrl = payload.paging?.next || null;
    params = undefined;
  }

  return items;
}

function toValueMap(rows) {
  return rows.reduce((accumulator, row) => {
    accumulator[row.date] = row.value;
    return accumulator;
  }, {});
}

function aggregateMediaEngagement(media, startDate, endDate) {
  const min = startDate;
  const max = endDate;
  const values = {};

  for (const date of enumerateDates(startDate, endDate)) {
    values[date] = 0;
  }

  for (const item of media) {
    if (!item.timestamp) {
      continue;
    }

    const date = formatDate(item.timestamp);

    if (date < min || date > max) {
      continue;
    }

    values[date] += Number(item.like_count || 0) + Number(item.comments_count || 0);
  }

  return values;
}

function parseMetaError(error) {
  return (
    error.response?.data?.error?.message ||
    error.response?.data?.error_user_msg ||
    error.message ||
    "Unknown Meta API error"
  );
}

async function resolveEngagementData(accessToken, accountId, startDate, endDate) {
  try {
    const rows = await fetchDailyTotalValueMetric(
      accessToken,
      accountId,
      "total_interactions",
      startDate,
      endDate,
    );

    return {
      rows,
      metrics: ["reach", "total_interactions"],
      engagementMethod: "Official Instagram account insight total_interactions queried daily.",
      statusNote:
        "Instagram reach is synced daily. Engagement totals use Instagram's official total interactions insight when available.",
    };
  } catch (error) {
    const media = await fetchAllMedia(accessToken, accountId);

    return {
      rows: Object.entries(aggregateMediaEngagement(media, startDate, endDate)).map(([date, value]) => ({
        date,
        value,
      })),
      metrics: ["reach", "media.like_count", "media.comments_count"],
      engagementMethod: "Fallback to media likes + comments grouped by media publish date.",
      engagementFallbackReason: parseMetaError(error),
      statusNote:
        "Instagram reach is synced daily. Engagement totals are using likes and comments from posts because official interaction insights are not available for the current Meta access.",
    };
  }
}

async function sync({ startDate, endDate }) {
  const config = getConfig();

  if (!isConfigured(config)) {
    return {
      platform: "instagram",
      records: [],
      status: {
        status: "needs_configuration",
        note: "Missing META_PAGE_ACCESS_TOKEN in .env.",
        lastError: null,
        lastSync: null,
      },
    };
  }

  try {
    const accountId = config.accountId || (await discoverAccountId(config.accessToken));

    if (!accountId) {
      return {
        platform: "instagram",
        records: [],
        status: {
          status: "needs_configuration",
          note: "Instagram business account ID could not be resolved. Set META_INSTAGRAM_BUSINESS_ACCOUNT_ID in .env.",
          lastError: null,
          lastSync: null,
        },
      };
    }

    const lastSyncTime = new Date().toISOString();
    const [profile, reachRows, engagementData] = await Promise.all([
      fetchProfile(config.accessToken, accountId),
      fetchReach(config.accessToken, accountId, startDate, endDate),
      resolveEngagementData(config.accessToken, accountId, startDate, endDate),
    ]);

    const reachByDate = toValueMap(reachRows);
    const engagementByDate = toValueMap(engagementData.rows);

    const dailyRecords = enumerateDates(startDate, endDate).map((date) =>
      createDailyMetricRecord({
        date,
        platform: "instagram",
        platformVisits: reachByDate[date] || 0,
        platformEngagements: engagementByDate[date] || 0,
        sourceMeta: {
          accountId,
          metrics: engagementData.metrics,
          engagementMethod: engagementData.engagementMethod,
          engagementFallbackReason: engagementData.engagementFallbackReason,
        },
        lastSyncTime,
      }),
    );

    const snapshotRecord = createSnapshotRecord({
      date: formatDate(lastSyncTime),
      platform: "instagram",
      followers: profile.followers_count ?? null,
      following: profile.follows_count ?? null,
      sourceMeta: {
        accountId,
        username: profile.username,
        mediaCount: profile.media_count,
      },
      lastSyncTime,
    });

    return {
      platform: "instagram",
      records: [...dailyRecords, snapshotRecord],
      status: {
        status: "connected",
        note: engagementData.statusNote,
        lastError: null,
        lastSync: lastSyncTime,
      },
    };
  } catch (error) {
    const message = parseMetaError(error);
    const wrapped = new Error(message);
    wrapped.platform = "instagram";
    throw wrapped;
  }
}

module.exports = {
  sync,
};
