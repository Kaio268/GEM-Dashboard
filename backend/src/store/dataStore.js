const fs = require("fs");
const path = require("path");
const { getDefaultPlatformStates } = require("../utils/platforms");

const STORE_PATH = path.resolve(__dirname, "../../data/dashboard-store.json");

function getDefaultStore() {
  const now = new Date().toISOString();

  return {
    schemaVersion: 1,
    meta: {
      createdAt: now,
      updatedAt: now,
      lastAttemptedSync: null,
      lastSuccessfulSync: null,
      syncWindowDays: 90,
      lastSyncSummary: null,
    },
    records: [],
    trafficSources: [],
    platformStates: getDefaultPlatformStates(),
    syncHistory: [],
  };
}

function ensureStoreDirectory() {
  fs.mkdirSync(path.dirname(STORE_PATH), { recursive: true });
}

function ensureStore() {
  ensureStoreDirectory();

  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, JSON.stringify(getDefaultStore(), null, 2));
  }
}

function readStore() {
  ensureStore();
  const raw = fs.readFileSync(STORE_PATH, "utf8");
  const parsed = JSON.parse(raw);

  return {
    ...getDefaultStore(),
    ...parsed,
    meta: {
      ...getDefaultStore().meta,
      ...(parsed.meta || {}),
    },
    platformStates: {
      ...getDefaultPlatformStates(),
      ...(parsed.platformStates || {}),
    },
    records: Array.isArray(parsed.records) ? parsed.records : [],
    trafficSources: Array.isArray(parsed.trafficSources) ? parsed.trafficSources : [],
    syncHistory: Array.isArray(parsed.syncHistory) ? parsed.syncHistory : [],
  };
}

function writeStore(store) {
  ensureStoreDirectory();
  const payload = {
    ...store,
    meta: {
      ...store.meta,
      updatedAt: new Date().toISOString(),
    },
  };

  fs.writeFileSync(STORE_PATH, JSON.stringify(payload, null, 2));
  return payload;
}

function mergePlatformRecords(existingRecords, platformId, incomingRecords) {
  if (!incomingRecords || incomingRecords.length === 0) {
    return existingRecords.slice();
  }

  const incomingKeys = new Set(
    incomingRecords.map((record) => `${platformId}:${record.date}:${record.recordType}`),
  );

  const preserved = existingRecords.filter((record) => {
    if (record.platform !== platformId) {
      return true;
    }

    return !incomingKeys.has(`${record.platform}:${record.date}:${record.recordType}`);
  });

  return preserved
    .concat(incomingRecords)
    .sort((left, right) => {
      if (left.date === right.date) {
        return `${left.platform}:${left.recordType}`.localeCompare(`${right.platform}:${right.recordType}`);
      }

      return left.date.localeCompare(right.date);
    });
}

module.exports = {
  STORE_PATH,
  getDefaultStore,
  mergePlatformRecords,
  readStore,
  writeStore,
};
