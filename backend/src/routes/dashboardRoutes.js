const express = require("express");
const { readStore } = require("../store/dataStore");
const {
  aggregateFollowerHistory,
  aggregateTimeseries,
  buildDashboardPayload,
  buildPlatformSummaries,
  buildStatus,
  buildSummary,
  parseDashboardOptions,
} = require("../utils/aggregations");

const router = express.Router();

router.get("/", (request, response) => {
  const options = parseDashboardOptions(request.query);
  const store = readStore();
  response.json(buildDashboardPayload(store, options));
});

router.get("/summary", (request, response) => {
  const options = parseDashboardOptions(request.query);
  const store = readStore();
  response.json({
    meta: {
      ...options,
      lastSuccessfulSync: store.meta.lastSuccessfulSync,
    },
    summary: buildSummary(store, options),
  });
});

router.get("/timeseries", (request, response) => {
  const options = parseDashboardOptions(request.query);
  const store = readStore();
  response.json({
    meta: options,
    timeseries: aggregateTimeseries(store, options),
  });
});

router.get("/platforms", (request, response) => {
  const options = parseDashboardOptions(request.query);
  const store = readStore();
  response.json({
    meta: options,
    platforms: buildPlatformSummaries(store, options),
  });
});

router.get("/followers", (request, response) => {
  const options = parseDashboardOptions(request.query);
  const store = readStore();
  response.json({
    meta: options,
    history: aggregateFollowerHistory(store, {
      interval: options.interval === "day" ? "week" : options.interval,
      days: Math.max(options.days || 0, 180),
      startDate: options.startDate,
      endDate: options.endDate,
      allTime: options.allTime,
    }),
  });
});

router.get("/status", (_request, response) => {
  const store = readStore();
  response.json(buildStatus(store));
});

module.exports = router;
