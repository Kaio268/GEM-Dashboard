export const DATE_RANGE_OPTIONS = [
  { id: "allTime", label: "All Time" },
  { id: "last7", label: "Last 7 Days" },
  { id: "last30", label: "Last 30 Days" },
  { id: "monthToDate", label: "Month to Date" },
  { id: "custom", label: "Custom Range" },
];

export const GRANULARITY_OPTIONS = [
  { id: "week", label: "Weekly" },
  { id: "month", label: "Monthly" },
  { id: "year", label: "Yearly" },
];

export const PLATFORM_OPTIONS = [
  { id: "all", label: "All Platforms" },
  { id: "website", label: "Website" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "instagram", label: "Instagram" },
  { id: "facebook", label: "Facebook" },
  { id: "x", label: "X" },
];

const DATE_INPUT_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const DASHBOARD_TABS = [
  { id: "overview", label: "Overview" },
  { id: "website", label: "Website Analytics" },
  { id: "social", label: "Social Media" },
  { id: "audience", label: "Audience" },
  { id: "table", label: "Data Table" },
  { id: "status", label: "Data Status" },
];

export const STATUS_META = {
  connected: { label: "Connected", tone: "success" },
  needs_configuration: { label: "Needs Setup", tone: "muted" },
  pending_verification: { label: "Pending Verification", tone: "warning" },
  pending_api_evaluation: { label: "Pending API Evaluation", tone: "muted" },
  sync_error: { label: "Needs Attention", tone: "danger" },
  healthy: { label: "Healthy", tone: "success" },
  partial: { label: "Partial", tone: "warning" },
  unconfigured: { label: "Setup Needed", tone: "muted" },
  idle: { label: "Idle", tone: "muted" },
};

export const PLATFORM_META = {
  all: {
    id: "all",
    label: "All Platforms",
    type: "all",
    accent: "#0f766e",
  },
  website: {
    id: "website",
    label: "Website",
    payloadId: "ga4",
    type: "website",
    accent: "#10b981",
    trafficKey: "websitePageViews",
    usersKey: "websiteUsers",
    sessionsKey: "websiteSessions",
  },
  linkedin: {
    id: "linkedin",
    label: "LinkedIn",
    payloadId: "linkedin",
    type: "social",
    accent: "#0ea5e9",
    visitsKey: "linkedinVisits",
    engagementsKey: "linkedinEngagements",
    followersKey: "linkedinFollowers",
    followingKey: "linkedinFollowing",
  },
  instagram: {
    id: "instagram",
    label: "Instagram",
    payloadId: "instagram",
    type: "social",
    accent: "#f59e0b",
    visitsKey: "instagramVisits",
    engagementsKey: "instagramEngagements",
    followersKey: "instagramFollowers",
    followingKey: "instagramFollowing",
  },
  facebook: {
    id: "facebook",
    label: "Facebook",
    payloadId: "facebook",
    type: "social",
    accent: "#8b5cf6",
    visitsKey: "facebookVisits",
    engagementsKey: "facebookEngagements",
    followersKey: "facebookFollowers",
    followingKey: "facebookFollowing",
  },
  x: {
    id: "x",
    label: "X",
    payloadId: "x",
    type: "social",
    accent: "#f43f5e",
    visitsKey: "xVisits",
    engagementsKey: "xEngagements",
    followersKey: "xFollowers",
    followingKey: "xFollowing",
  },
};

export function toDate(value) {
  if (!value) {
    return null;
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T12:00:00Z`);
  }

  return new Date(value);
}

export function formatNumber(value) {
  if (value === null || value === undefined) {
    return "--";
  }

  return new Intl.NumberFormat("en-US").format(value);
}

export function formatLongDate(value) {
  const date = toDate(value);

  if (!date || Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatShortDate(value) {
  const date = toDate(value);

  if (!date || Number.isNaN(date.getTime())) {
    return "--";
  }

  return date.toLocaleDateString("en-US", {
    month: "numeric",
    day: "numeric",
    year: "numeric",
  });
}

export function formatMonthShort(value) {
  const date = toDate(value);

  if (!date || Number.isNaN(date.getTime())) {
    return "--";
  }

  return date.toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(value) {
  const date = toDate(value);

  if (!date || Number.isNaN(date.getTime())) {
    return "Not synced yet";
  }

  return date.toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function formatPercentChange(value) {
  if (value === null || value === undefined) {
    return "No prior comparison";
  }

  return `${value >= 0 ? "+" : "-"}${Math.abs(value).toFixed(1)}% vs previous period`;
}

export function getFriendlySchedule(cron) {
  if (!cron) {
    return "Manual refresh only";
  }

  if (cron === "0 */6 * * *") {
    return "Every 6 hours";
  }

  return `Scheduled by cron: ${cron}`;
}

export function getTokenExpiryLabel(value) {
  if (!value) {
    return "Not provided";
  }

  const expiry = toDate(value);

  if (!expiry || Number.isNaN(expiry.getTime())) {
    return "Not provided";
  }

  const daysLeft = Math.ceil((expiry.getTime() - Date.now()) / (24 * 60 * 60 * 1000));

  if (daysLeft < 0) {
    return `Expired on ${formatLongDate(value)}`;
  }

  return `${formatLongDate(value)} (${daysLeft} days left)`;
}

export function getStatusMeta(status) {
  return STATUS_META[status] || { label: status, tone: "muted" };
}

export function formatLocalDateInput(value) {
  const date = value ? new Date(value) : new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isDateInputValue(value) {
  return typeof value === "string" && DATE_INPUT_PATTERN.test(value);
}

function addDaysToDateInput(value, days) {
  const date = toDate(value);

  if (!date || Number.isNaN(date.getTime())) {
    return value;
  }

  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function normalizeAvailableDataRange(range = {}) {
  const startDate = isDateInputValue(range?.startDate) ? range.startDate : null;
  const endDate = isDateInputValue(range?.endDate) ? range.endDate : null;

  if (startDate && endDate && startDate > endDate) {
    return {
      startDate: null,
      endDate: null,
    };
  }

  return {
    startDate,
    endDate,
  };
}

export function getDashboardAvailableDataRange(dashboards = {}) {
  const payloads = Object.values(dashboards);

  for (const payload of payloads) {
    const range = normalizeAvailableDataRange(
      payload?.meta?.availableDataRange || payload?.status?.availableDataRange,
    );

    if (range.startDate || range.endDate) {
      return range;
    }

    const syncRange = normalizeAvailableDataRange(payload?.status?.lastSyncSummary);

    if (syncRange.startDate || syncRange.endDate) {
      return syncRange;
    }
  }

  return {
    startDate: null,
    endDate: null,
  };
}

export function clampDateToAvailableRange(value, availableDataRange = {}) {
  if (!isDateInputValue(value)) {
    return value;
  }

  const { startDate, endDate } = normalizeAvailableDataRange(availableDataRange);

  if (startDate && value < startDate) {
    return startDate;
  }

  if (endDate && value > endDate) {
    return endDate;
  }

  return value;
}

export function clampFiltersToAvailableRange(filters, availableDataRange = {}) {
  const customStart = clampDateToAvailableRange(filters.customStart, availableDataRange);
  const customEnd = clampDateToAvailableRange(filters.customEnd, availableDataRange);

  if (customStart === filters.customStart && customEnd === filters.customEnd) {
    return filters;
  }

  return {
    ...filters,
    customStart,
    customEnd,
  };
}

function clampDateRangeToAvailableRange(startDate, endDate, availableDataRange = {}) {
  const nextEndDate = clampDateToAvailableRange(endDate, availableDataRange);
  let nextStartDate = clampDateToAvailableRange(startDate, availableDataRange);

  if (nextStartDate && nextEndDate && nextStartDate > nextEndDate) {
    nextStartDate = nextEndDate;
  }

  return {
    startDate: nextStartDate,
    endDate: nextEndDate,
  };
}

export function getTodayDateString() {
  return formatLocalDateInput(new Date());
}

export function getMonthStartDateString(reference = new Date()) {
  return formatLocalDateInput(new Date(reference.getFullYear(), reference.getMonth(), 1));
}

export function getDateRangeRequest(filters, availableDataRange = {}) {
  if (filters.dateRange === "allTime") {
    return { allTime: true };
  }

  const { endDate } = normalizeAvailableDataRange(availableDataRange);
  const requestEndDate = endDate || getTodayDateString();

  if (filters.dateRange === "last7") {
    return clampDateRangeToAvailableRange(addDaysToDateInput(requestEndDate, -6), requestEndDate, availableDataRange);
  }

  if (filters.dateRange === "last30") {
    return clampDateRangeToAvailableRange(addDaysToDateInput(requestEndDate, -29), requestEndDate, availableDataRange);
  }

  if (filters.dateRange === "monthToDate") {
    return clampDateRangeToAvailableRange(
      getMonthStartDateString(toDate(requestEndDate)),
      requestEndDate,
      availableDataRange,
    );
  }

  return clampDateRangeToAvailableRange(filters.customStart, filters.customEnd, availableDataRange);
}

export function buildDashboardQuery(filters, interval, availableDataRange = {}) {
  const params = new URLSearchParams({ interval });
  const request = getDateRangeRequest(filters, availableDataRange);

  if (request.allTime) {
    params.set("allTime", "1");
  }

  if (request.days) {
    params.set("days", String(request.days));
  }

  if (request.startDate && request.endDate) {
    params.set("startDate", request.startDate);
    params.set("endDate", request.endDate);
  }

  return params.toString();
}

export function getRangeLabel(filters, meta = {}) {
  if (filters.dateRange === "allTime") {
    return "All Time";
  }

  const endDateLabel = formatLongDate(meta.endDate || getTodayDateString());

  if (filters.dateRange === "last7") {
    return `Last 7 Days through ${endDateLabel}`;
  }

  if (filters.dateRange === "last30") {
    return `Last 30 Days through ${endDateLabel}`;
  }

  if (filters.dateRange === "monthToDate") {
    return `Month to Date through ${endDateLabel}`;
  }

  if (meta.startDate && meta.endDate) {
    return `${formatLongDate(meta.startDate)} to ${formatLongDate(meta.endDate)}`;
  }

  if (filters.customStart && filters.customEnd) {
    return `${formatLongDate(filters.customStart)} to ${formatLongDate(filters.customEnd)}`;
  }

  return "Custom Range";
}

export function getBucketPeriodLabel(row, granularity, metaEndDate) {
  if (!row) {
    return "No period";
  }

  if (granularity === "week") {
    if (metaEndDate && row.endDate > metaEndDate) {
      return `Week ending ${formatLongDate(row.endDate)} (through ${formatLongDate(metaEndDate)})`;
    }

    return `Week ending ${formatLongDate(row.endDate)}`;
  }

  if (granularity === "month") {
    if (metaEndDate && row.endDate > metaEndDate) {
      return `Month to date through ${formatLongDate(metaEndDate)}`;
    }

    return `Month of ${row.label}`;
  }

  if (metaEndDate && row.endDate > metaEndDate) {
    return `Year to date through ${formatLongDate(metaEndDate)}`;
  }

  return `FY ${row.label}`;
}

export function decorateTrendRows(rows = [], granularity, meta = {}) {
  return rows.map((row) => ({
    ...row,
    axisLabel:
      granularity === "year"
        ? `FY ${row.label}`
        : granularity === "month"
          ? row.label
          : formatShortDate(row.endDate),
    periodLabel: getBucketPeriodLabel(row, granularity, meta.endDate),
  }));
}

export function sumSocialWindowTotals(summary = {}) {
  return {
    visits:
      (summary.facebookVisits || 0) +
      (summary.instagramVisits || 0) +
      (summary.linkedinVisits || 0) +
      (summary.xVisits || 0),
    engagements:
      (summary.facebookEngagements || 0) +
      (summary.instagramEngagements || 0) +
      (summary.linkedinEngagements || 0) +
      (summary.xEngagements || 0),
  };
}

export function getPlatformRecord(platforms = [], platformFilter) {
  if (platformFilter === "website") {
    return platforms.find((platform) => platform.id === "ga4") || null;
  }

  if (platformFilter === "all") {
    return null;
  }

  return platforms.find((platform) => platform.id === platformFilter) || null;
}

export function getBreakdownRows(platforms = []) {
  const byId = Object.fromEntries(platforms.map((platform) => [platform.id, platform]));

  return [
    {
      id: "ga4",
      label: "Website",
      traffic: byId.ga4?.windowTraffic || 0,
      status: byId.ga4?.status || "needs_configuration",
      accent: byId.ga4?.accent || "#10b981",
    },
    {
      id: "linkedin",
      label: "LinkedIn",
      traffic: byId.linkedin?.windowTraffic || 0,
      status: byId.linkedin?.status || "pending_verification",
      accent: byId.linkedin?.accent || "#0ea5e9",
    },
    {
      id: "instagram",
      label: "Instagram",
      traffic: byId.instagram?.windowTraffic || 0,
      status: byId.instagram?.status || "needs_configuration",
      accent: byId.instagram?.accent || "#f59e0b",
    },
    {
      id: "facebook",
      label: "Facebook",
      traffic: byId.facebook?.windowTraffic || 0,
      status: byId.facebook?.status || "needs_configuration",
      accent: byId.facebook?.accent || "#8b5cf6",
    },
    {
      id: "x",
      label: "X",
      traffic: byId.x?.windowTraffic || 0,
      status: byId.x?.status || "pending_api_evaluation",
      accent: byId.x?.accent || "#f43f5e",
    },
  ];
}

function createFollowerLookup(history = []) {
  return history.reduce((lookup, row) => {
    lookup[row.date] = row;
    return lookup;
  }, {});
}

function buildWeekLabel(row, metaEndDate) {
  return formatShortDate(row.endDate);
}

function buildMonthSummaryLabel(row, metaEndDate) {
  const prefix = metaEndDate && row.endDate > metaEndDate ? "MTD" : "FM";
  const month = toDate(row.startDate)?.toLocaleDateString("en-US", { month: "short" }) || row.label;
  const year = toDate(row.startDate)?.getFullYear() || row.label;
  return `${prefix} - ${month} ${year}`;
}

function buildYearSummaryLabel(row, metaEndDate) {
  const prefix = metaEndDate && row.endDate > metaEndDate ? "YTD" : "FY";
  return `${prefix} ${row.label}`;
}

function mergeFollowerData(row, followerRow = {}) {
  return {
    linkedinFollowers: followerRow.linkedinFollowers ?? null,
    linkedinFollowing: followerRow.linkedinFollowing ?? null,
    instagramFollowers: followerRow.instagramFollowers ?? null,
    instagramFollowing: followerRow.instagramFollowing ?? null,
    facebookFollowers: followerRow.facebookFollowers ?? null,
    facebookFollowing: followerRow.facebookFollowing ?? null,
    xFollowers: followerRow.xFollowers ?? null,
    xFollowing: followerRow.xFollowing ?? null,
  };
}

function createTableRow(row, rowType, label, followerRow) {
  return {
    id: `${rowType}-${row.date}`,
    rowType,
    sortDate: row.endDate,
    dateLabel: label,
    websitePageViews: row.websitePageViews || 0,
    websiteUsers: row.websiteUsers || 0,
    linkedinVisits: row.linkedinVisits || 0,
    linkedinEngagements: row.linkedinEngagements || 0,
    instagramVisits: row.instagramVisits || 0,
    instagramEngagements: row.instagramEngagements || 0,
    facebookVisits: row.facebookVisits || 0,
    facebookEngagements: row.facebookEngagements || 0,
    xVisits: row.xVisits || 0,
    xEngagements: row.xEngagements || 0,
    totalTraffic: row.totalTraffic || 0,
    totalEngagements: row.totalEngagements || 0,
    ...mergeFollowerData(row, followerRow),
  };
}

function rowPrecedence(rowType) {
  if (rowType === "week") {
    return 0;
  }

  if (rowType === "month") {
    return 1;
  }

  return 2;
}

export function buildTableRows(payloads, granularity, dateRange = "last30") {
  const weekPayload = payloads.week;
  const monthPayload = payloads.month;
  const yearPayload = payloads.year;
  const metaEndDate = weekPayload?.meta?.endDate || monthPayload?.meta?.endDate || yearPayload?.meta?.endDate;

  const weekFollowers = createFollowerLookup(weekPayload?.followers?.history || []);
  const monthFollowers = createFollowerLookup(monthPayload?.followers?.history || []);
  const yearFollowers = createFollowerLookup(yearPayload?.followers?.history || []);

  const weekRows = (weekPayload?.table || []).map((row) =>
    createTableRow(row, "week", buildWeekLabel(row, metaEndDate), weekFollowers[row.date]),
  );
  const monthRows = (monthPayload?.table || []).map((row) =>
    createTableRow(row, "month", buildMonthSummaryLabel(row, metaEndDate), monthFollowers[row.date]),
  );
  const yearRows = (yearPayload?.table || []).map((row) =>
    createTableRow(row, "year", buildYearSummaryLabel(row, metaEndDate), yearFollowers[row.date]),
  );

  let rows = [];

  if (granularity === "week") {
    rows = dateRange === "allTime" ? [...weekRows, ...monthRows, ...yearRows] : [...weekRows, ...monthRows];
  } else if (granularity === "month") {
    rows = [...monthRows];
  } else {
    rows = [...yearRows];
  }

  return rows.sort((left, right) => {
    if (left.sortDate === right.sortDate) {
      return rowPrecedence(left.rowType) - rowPrecedence(right.rowType);
    }

    return right.sortDate.localeCompare(left.sortDate);
  });
}

export function getVisibleTableGroups(platformFilter) {
  if (platformFilter === "all") {
    return ["date", "website", "linkedin", "instagram", "facebook", "x", "totals"];
  }

  if (platformFilter === "website") {
    return ["date", "website"];
  }

  return ["date", platformFilter];
}

export function isCustomRangeValid(filters, availableDataRange = {}) {
  if (filters.dateRange !== "custom") {
    return true;
  }

  if (!filters.customStart || !filters.customEnd || filters.customStart > filters.customEnd) {
    return false;
  }

  const { startDate, endDate } = normalizeAvailableDataRange(availableDataRange);

  if (startDate && filters.customStart < startDate) {
    return false;
  }

  if (endDate && filters.customEnd > endDate) {
    return false;
  }

  return true;
}
