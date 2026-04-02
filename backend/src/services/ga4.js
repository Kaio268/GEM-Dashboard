const axios = require("axios");
const { enumerateDates, formatDate } = require("../utils/date");
const { createDailyMetricRecord } = require("../utils/normalize");

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const REPORT_URL = "https://analyticsdata.googleapis.com/v1beta";

function getConfig() {
  return {
    clientId: process.env.GA_CLIENT_ID,
    clientSecret: process.env.GA_CLIENT_SECRET,
    refreshToken: process.env.GA_REFRESH_TOKEN,
    propertyId: process.env.GA_PROPERTY_ID,
  };
}

function isConfigured(config) {
  return Boolean(config.clientId && config.clientSecret && config.refreshToken && config.propertyId);
}

async function refreshAccessToken(config) {
  const params = new URLSearchParams({
    client_id: config.clientId,
    client_secret: config.clientSecret,
    refresh_token: config.refreshToken,
    grant_type: "refresh_token",
  });

  const response = await axios.post(TOKEN_URL, params.toString(), {
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    timeout: 15000,
  });

  return response.data.access_token;
}

async function runReport(accessToken, propertyId, body) {
  const response = await axios.post(`${REPORT_URL}/properties/${propertyId}:runReport`, body, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    timeout: 15000,
  });

  return response.data;
}

function parseGaDate(value) {
  return `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`;
}

function createEmptyMetricMap(startDate, endDate) {
  return enumerateDates(startDate, endDate).reduce((accumulator, date) => {
    accumulator[date] = {
      websitePageViews: 0,
      websiteUsers: 0,
      websiteSessions: 0,
    };

    return accumulator;
  }, {});
}

function normalizeDailyReport(report, startDate, endDate, lastSyncTime, propertyId) {
  const metricMap = createEmptyMetricMap(startDate, endDate);

  for (const row of report.rows || []) {
    const date = parseGaDate(row.dimensionValues?.[0]?.value || "");

    if (!metricMap[date]) {
      continue;
    }

    metricMap[date] = {
      websitePageViews: Number(row.metricValues?.[0]?.value || 0),
      websiteUsers: Number(row.metricValues?.[1]?.value || 0),
      websiteSessions: Number(row.metricValues?.[2]?.value || 0),
    };
  }

  return Object.entries(metricMap).map(([date, metrics]) =>
    createDailyMetricRecord({
      date,
      platform: "ga4",
      websitePageViews: metrics.websitePageViews,
      websiteUsers: metrics.websiteUsers,
      websiteSessions: metrics.websiteSessions,
      sourceMeta: {
        propertyId,
        metrics: ["screenPageViews", "totalUsers", "sessions"],
      },
      lastSyncTime,
    }),
  );
}

function normalizeTrafficSources(report, lastSyncTime, propertyId, startDate, endDate) {
  return (report.rows || []).map((row) => ({
    source: row.dimensionValues?.[0]?.value || "(direct)",
    sessions: Number(row.metricValues?.[0]?.value || 0),
    propertyId,
    startDate,
    endDate,
    lastSyncTime,
  }));
}

function parseGaError(error) {
  return (
    error.response?.data?.error?.message ||
    error.response?.data?.error_description ||
    error.message ||
    "Unknown Google Analytics error"
  );
}

async function sync({ startDate, endDate }) {
  const config = getConfig();

  if (!isConfigured(config)) {
    return {
      platform: "ga4",
      records: [],
      trafficSources: [],
      status: {
        status: "needs_configuration",
        note: "Missing GA4 OAuth credentials or refresh token in .env.",
        lastError: null,
        lastSync: null,
      },
    };
  }

  try {
    const lastSyncTime = new Date().toISOString();
    const accessToken = await refreshAccessToken(config);

    const [dailyReport, sourceReport] = await Promise.all([
      runReport(accessToken, config.propertyId, {
        dateRanges: [{ startDate, endDate }],
        metrics: [{ name: "screenPageViews" }, { name: "totalUsers" }, { name: "sessions" }],
        dimensions: [{ name: "date" }],
      }),
      runReport(accessToken, config.propertyId, {
        dateRanges: [{ startDate, endDate }],
        metrics: [{ name: "sessions" }],
        dimensions: [{ name: "sessionSource" }],
        orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
        limit: 10,
      }),
    ]);

    return {
      platform: "ga4",
      records: normalizeDailyReport(
        dailyReport,
        startDate,
        endDate,
        lastSyncTime,
        config.propertyId,
      ),
      trafficSources: normalizeTrafficSources(
        sourceReport,
        lastSyncTime,
        config.propertyId,
        startDate,
        endDate,
      ),
      status: {
        status: "connected",
        note: `Daily GA4 metrics synced for ${startDate} through ${endDate}.`,
        lastError: null,
        lastSync: lastSyncTime,
      },
    };
  } catch (error) {
    const message = parseGaError(error);
    const wrapped = new Error(message);
    wrapped.platform = "ga4";
    throw wrapped;
  }
}

module.exports = {
  sync,
};
