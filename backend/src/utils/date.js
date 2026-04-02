const DAY_IN_MS = 24 * 60 * 60 * 1000;
const DEFAULT_REPORTING_TIMEZONE = "America/New_York";

function toUtcDate(value) {
  if (value instanceof Date) {
    return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
  }

  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T00:00:00.000Z`);
  }

  return toUtcDate(new Date(value));
}

function formatDate(value) {
  return toUtcDate(value).toISOString().slice(0, 10);
}

function getReportingTimeZone() {
  return process.env.REPORTING_TIMEZONE || DEFAULT_REPORTING_TIMEZONE;
}

function getDatePartsInTimeZone(value, timeZone = getReportingTimeZone()) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  return formatter.formatToParts(new Date(value)).reduce((accumulator, part) => {
    if (part.type !== "literal") {
      accumulator[part.type] = part.value;
    }

    return accumulator;
  }, {});
}

function getCurrentDateInTimeZone(timeZone = getReportingTimeZone()) {
  const parts = getDatePartsInTimeZone(new Date(), timeZone);
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function addDays(value, days) {
  const date = toUtcDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

function enumerateDates(startDate, endDate) {
  const dates = [];
  let cursor = toUtcDate(startDate);
  const end = toUtcDate(endDate);

  while (cursor <= end) {
    dates.push(formatDate(cursor));
    cursor = addDays(cursor, 1);
  }

  return dates;
}

function chunkDateRange(startDate, endDate, maxDaysPerChunk) {
  const chunks = [];
  let cursor = toUtcDate(startDate);
  const end = toUtcDate(endDate);

  while (cursor <= end) {
    const chunkEnd = addDays(cursor, maxDaysPerChunk - 1);
    const boundedEnd = chunkEnd <= end ? chunkEnd : end;

    chunks.push({
      startDate: formatDate(cursor),
      endDate: formatDate(boundedEnd),
    });

    cursor = addDays(boundedEnd, 1);
  }

  return chunks;
}

function getRelativeStartDate(days, endDate = getCurrentDateInTimeZone()) {
  const end = toUtcDate(endDate);
  return formatDate(addDays(end, -Math.max(days - 1, 0)));
}

function getWeekBucket(value) {
  const date = toUtcDate(value);
  const weekday = date.getUTCDay();
  const start = addDays(date, -weekday);
  const end = addDays(start, 6);

  return {
    key: formatDate(end),
    label: end.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }),
    startDate: formatDate(start),
    endDate: formatDate(end),
  };
}

function getMonthBucket(value) {
  const date = toUtcDate(value);
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
  const end = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0));

  return {
    key: `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`,
    label: start.toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }),
    startDate: formatDate(start),
    endDate: formatDate(end),
  };
}

function getYearBucket(value) {
  const date = toUtcDate(value);
  const start = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const end = new Date(Date.UTC(date.getUTCFullYear(), 11, 31));

  return {
    key: String(date.getUTCFullYear()),
    label: String(date.getUTCFullYear()),
    startDate: formatDate(start),
    endDate: formatDate(end),
  };
}

function getDayBucket(value) {
  const date = toUtcDate(value);

  return {
    key: formatDate(date),
    label: date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }),
    startDate: formatDate(date),
    endDate: formatDate(date),
  };
}

function getBucket(value, interval) {
  if (interval === "year") {
    return getYearBucket(value);
  }

  if (interval === "month") {
    return getMonthBucket(value);
  }

  if (interval === "day") {
    return getDayBucket(value);
  }

  return getWeekBucket(value);
}

function clampPositiveInteger(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

module.exports = {
  DAY_IN_MS,
  addDays,
  chunkDateRange,
  clampPositiveInteger,
  enumerateDates,
  formatDate,
  getCurrentDateInTimeZone,
  getBucket,
  getReportingTimeZone,
  getRelativeStartDate,
  getYearBucket,
  toUtcDate,
};
