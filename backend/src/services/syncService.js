const { mergePlatformRecords, readStore, writeStore } = require("../store/dataStore");
const {
  clampPositiveInteger,
  getCurrentDateInTimeZone,
  getRelativeStartDate,
} = require("../utils/date");
const ga4 = require("./ga4");
const facebook = require("./metaFacebook");
const instagram = require("./metaInstagram");
const linkedin = require("./linkedin");
const x = require("./x");

const PLATFORM_SERVICES = [ga4, facebook, instagram, linkedin, x];

function getResolvedWindowDays(days, store) {
  return clampPositiveInteger(
    days,
    clampPositiveInteger(process.env.SYNC_WINDOW_DAYS, store.meta.syncWindowDays || 90),
  );
}

async function runSync({ days, trigger = "manual" } = {}) {
  const originalStore = readStore();
  const resolvedDays = getResolvedWindowDays(days, originalStore);
  const endDate = getCurrentDateInTimeZone();
  const startDate = getRelativeStartDate(resolvedDays, endDate);
  const startedAt = new Date().toISOString();
  const workingStore = {
    ...originalStore,
    meta: {
      ...originalStore.meta,
      lastAttemptedSync: startedAt,
      syncWindowDays: resolvedDays,
    },
    records: originalStore.records.slice(),
    trafficSources: originalStore.trafficSources.slice(),
    platformStates: {
      ...originalStore.platformStates,
    },
    syncHistory: originalStore.syncHistory.slice(),
  };

  const successes = [];
  const failures = [];
  const skipped = [];

  for (const service of PLATFORM_SERVICES) {
    try {
      const result = await service.sync({ startDate, endDate });
      const currentState = workingStore.platformStates[result.platform] || {};

      if (Array.isArray(result.records) && result.records.length > 0) {
        workingStore.records = mergePlatformRecords(
          workingStore.records,
          result.platform,
          result.records,
        );
      }

      if (result.platform === "ga4" && Array.isArray(result.trafficSources)) {
        workingStore.trafficSources = result.trafficSources;
      }

      workingStore.platformStates[result.platform] = {
        ...currentState,
        ...result.status,
      };

      if (result.status.status === "connected") {
        successes.push({
          platform: result.platform,
          recordCount: result.records.length,
        });
      } else {
        skipped.push({
          platform: result.platform,
          status: result.status.status,
          note: result.status.note,
        });
      }
    } catch (error) {
      const platformId = error.platform || "unknown";
      const currentState = workingStore.platformStates[platformId] || {};
      const message = error.message || "Unknown sync error";

      workingStore.platformStates[platformId] = {
        ...currentState,
        status: "sync_error",
        lastError: message,
        note: message,
      };

      failures.push({
        platform: platformId,
        error: message,
      });
    }
  }

  const completedAt = new Date().toISOString();
  const summary = {
    trigger,
    startedAt,
    completedAt,
    startDate,
    endDate,
    successes,
    failures,
    skipped,
  };

  workingStore.meta.lastSyncSummary = summary;

  if (successes.length > 0) {
    workingStore.meta.lastSuccessfulSync = completedAt;
  }

  workingStore.syncHistory = [summary, ...workingStore.syncHistory].slice(0, 20);
  const saved = writeStore(workingStore);

  return {
    ...summary,
    lastSuccessfulSync: saved.meta.lastSuccessfulSync,
  };
}

module.exports = {
  runSync,
};
