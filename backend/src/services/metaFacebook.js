const axios = require("axios");
const { chunkDateRange, enumerateDates, formatDate } = require("../utils/date");
const { createDailyMetricRecord, createSnapshotRecord } = require("../utils/normalize");

const GRAPH_URL = "https://graph.facebook.com/v25.0";

function getConfig() {
  return {
    accessToken: process.env.META_PAGE_ACCESS_TOKEN,
    pageId: process.env.META_FACEBOOK_PAGE_ID || "me",
    tokenExpiresAt: process.env.META_TOKEN_EXPIRES_AT || "2026-05-31",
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

async function fetchPageInfo(config) {
  return graphGet("/me", {
    fields: "id,name,followers_count,fan_count",
    access_token: config.accessToken,
  });
}

async function fetchMetric(config, metric, startDate, endDate) {
  const chunks = chunkDateRange(startDate, endDate, 90);
  const values = [];

  for (const chunk of chunks) {
    const data = await graphGet("/me/insights", {
      metric,
      period: "day",
      since: chunk.startDate,
      until: chunk.endDate,
      access_token: config.accessToken,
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

function toValueMap(rows) {
  return rows.reduce((accumulator, row) => {
    accumulator[row.date] = row.value;
    return accumulator;
  }, {});
}

function parseMetaError(error) {
  return (
    error.response?.data?.error?.message ||
    error.response?.data?.error_user_msg ||
    error.message ||
    "Unknown Meta API error"
  );
}

async function sync({ startDate, endDate }) {
  const config = getConfig();

  if (!isConfigured(config)) {
    return {
      platform: "facebook",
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
    const lastSyncTime = new Date().toISOString();
    const [pageInfo, views, engagements] = await Promise.all([
      fetchPageInfo(config),
      fetchMetric(config, "page_media_view", startDate, endDate),
      fetchMetric(config, "page_post_engagements", startDate, endDate),
    ]);

    const viewsByDate = toValueMap(views);
    const engagementsByDate = toValueMap(engagements);
    const dailyRecords = enumerateDates(startDate, endDate).map((date) =>
      createDailyMetricRecord({
        date,
        platform: "facebook",
        platformVisits: viewsByDate[date] || 0,
        platformEngagements: engagementsByDate[date] || 0,
        sourceMeta: {
          pageId: pageInfo.id || config.pageId,
          metrics: ["page_media_view", "page_post_engagements"],
        },
        lastSyncTime,
      }),
    );

    const snapshotRecord = createSnapshotRecord({
      date: formatDate(lastSyncTime),
      platform: "facebook",
      followers: pageInfo.followers_count ?? pageInfo.fan_count ?? null,
      following: null,
      sourceMeta: {
        pageId: pageInfo.id || config.pageId,
        pageName: pageInfo.name || "Facebook Page",
      },
      lastSyncTime,
    });

    return {
      platform: "facebook",
      records: [...dailyRecords, snapshotRecord],
      status: {
        status: "connected",
        note: `Facebook views, engagements, and followers synced. Renew the page token before ${config.tokenExpiresAt}.`,
        lastError: null,
        lastSync: lastSyncTime,
      },
    };
  } catch (error) {
    const message = parseMetaError(error);
    const wrapped = new Error(message);
    wrapped.platform = "facebook";
    throw wrapped;
  }
}

module.exports = {
  sync,
};
