import { useEffect, useRef, useState } from "react";
import gemLogo from "./assets/gem-logo.png";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  buildDashboardQuery,
  buildTableRows,
  clampDateToAvailableRange,
  clampFiltersToAvailableRange,
  DATE_RANGE_OPTIONS,
  decorateTrendRows,
  formatDateTime,
  formatLongDate,
  formatNumber,
  formatPercentChange,
  formatShortDate,
  getDashboardAvailableDataRange,
  getVisibleTableGroups,
  getMonthStartDateString,
  getRangeLabel,
  getTodayDateString,
  GRANULARITY_OPTIONS,
  isCustomRangeValid,
  PLATFORM_OPTIONS,
} from "./dashboardUtils";

const TABLE_COLUMNS = [
  { key: "dateLabel", label: "Date", group: "date", sticky: true },
  { key: "websitePageViews", label: "Website PV", group: "website", platformId: "ga4" },
  { key: "websiteUsers", label: "Website Users", group: "website", platformId: "ga4" },
  { key: "linkedinVisits", label: "LinkedIn Visits", group: "linkedin", platformId: "linkedin" },
  { key: "linkedinEngagements", label: "LinkedIn Engagements", group: "linkedin", platformId: "linkedin" },
  { key: "instagramVisits", label: "Instagram Reach", group: "instagram", platformId: "instagram" },
  { key: "instagramEngagements", label: "Instagram Engagements", group: "instagram", platformId: "instagram" },
  { key: "facebookVisits", label: "Facebook Visits (Views)", group: "facebook", platformId: "facebook" },
  { key: "facebookEngagements", label: "Facebook Engagements", group: "facebook", platformId: "facebook" },
  { key: "xVisits", label: "X Visits", group: "x", platformId: "x" },
  { key: "xEngagements", label: "X Engagements", group: "x", platformId: "x" },
  { key: "totalTraffic", label: "Total Traffic", group: "totals" },
  { key: "totalEngagements", label: "Total Engagement", group: "totals" },
  { key: "linkedinFollowers", label: "LinkedIn Followers", group: "linkedin", platformId: "linkedin" },
  { key: "linkedinFollowing", label: "LinkedIn Following", group: "linkedin", platformId: "linkedin" },
  { key: "instagramFollowers", label: "Instagram Followers", group: "instagram", platformId: "instagram" },
  { key: "instagramFollowing", label: "Instagram Following", group: "instagram", platformId: "instagram" },
  { key: "xFollowers", label: "X Followers", group: "x", platformId: "x" },
  { key: "xFollowing", label: "X Following", group: "x", platformId: "x" },
  { key: "facebookFollowers", label: "Facebook Followers", group: "facebook", platformId: "facebook" },
  { key: "facebookFollowing", label: "Facebook Following", group: "facebook", platformId: "facebook" },
];

const MOBILE_GROUP_LABELS = {
  website: "Website",
  linkedin: "LinkedIn",
  instagram: "Instagram",
  facebook: "Facebook",
  x: "X",
};

const MOBILE_SUMMARY_METRICS = {
  all: [
    { key: "totalTraffic", label: "Total Traffic" },
    { key: "totalEngagements", label: "Total Engagement" },
  ],
  website: [
    { key: "websitePageViews", label: "Website PV" },
    { key: "websiteUsers", label: "Website Users" },
  ],
  linkedin: [
    { key: "linkedinVisits", label: "LinkedIn Visits" },
    { key: "linkedinEngagements", label: "LinkedIn Engagements" },
  ],
  instagram: [
    { key: "instagramVisits", label: "Instagram Reach" },
    { key: "instagramEngagements", label: "Instagram Engagements" },
  ],
  facebook: [
    { key: "facebookVisits", label: "Facebook Visits" },
    { key: "facebookEngagements", label: "Facebook Engagements" },
  ],
  x: [
    { key: "xVisits", label: "X Visits" },
    { key: "xEngagements", label: "X Engagements" },
  ],
};

const MOBILE_ROW_TYPE_LABELS = {
  week: "Weekly",
  month: "Monthly Summary",
  year: "Yearly Summary",
};

const CHART_BRAND_COLORS = {
  website: "#1A5C38",
  facebook: "#1877F2",
  instagram: "#C13584",
  instagramSecondary: "#833AB4",
  linkedin: "#A6CAEC",
  x: "#0B2341",
  highlight: "#AEEA00",
  websiteSecondary: "#3B7D23",
};

const PLATFORM_TRAFFIC_SERIES = [
  {
    id: "website",
    payloadId: "ga4",
    label: "Website PV",
    chartLabel: "Website",
    dataKey: "websitePageViews",
    color: CHART_BRAND_COLORS.website,
    title: "Website Traffic Over Time",
  },
  {
    id: "linkedin",
    payloadId: "linkedin",
    label: "LinkedIn Visits",
    chartLabel: "LinkedIn",
    dataKey: "linkedinVisits",
    color: "#A6CAEC",
    title: "LinkedIn Traffic Over Time",
  },
  {
    id: "instagram",
    payloadId: "instagram",
    label: "Instagram Reach",
    chartLabel: "Instagram",
    dataKey: "instagramVisits",
    color: CHART_BRAND_COLORS.instagram,
    title: "Instagram Reach Over Time",
  },
  {
    id: "facebook",
    payloadId: "facebook",
    label: "Facebook Visits",
    chartLabel: "Facebook",
    dataKey: "facebookVisits",
    color: CHART_BRAND_COLORS.facebook,
    title: "Facebook Traffic Over Time",
  },
  {
    id: "x",
    payloadId: "x",
    label: "X Visits",
    chartLabel: "X",
    dataKey: "xVisits",
    color: "#0B2341",
    title: "X Traffic Over Time",
  },
];

const SOCIAL_ENGAGEMENT_SERIES = [
  {
    id: "linkedin",
    label: "LinkedIn",
    visitsKey: "linkedinVisits",
    engagementsKey: "linkedinEngagements",
    color: "#A6CAEC",
  },
  {
    id: "instagram",
    label: "Instagram",
    visitsKey: "instagramVisits",
    engagementsKey: "instagramEngagements",
    color: CHART_BRAND_COLORS.instagram,
  },
  {
    id: "facebook",
    label: "Facebook",
    visitsKey: "facebookVisits",
    engagementsKey: "facebookEngagements",
    color: CHART_BRAND_COLORS.facebook,
  },
  {
    id: "x",
    label: "X",
    visitsKey: "xVisits",
    engagementsKey: "xEngagements",
    color: "#0B2341",
  },
];

const CHART_TOOLTIP_STYLE = {
  backgroundColor: "rgba(11, 35, 65, 0.96)",
  border: "1px solid rgba(174, 234, 0, 0.28)",
  borderRadius: "16px",
  color: "#ffffff",
  boxShadow: "0 18px 36px rgba(11, 35, 65, 0.26)",
};

function formatCompactNumber(value) {
  if (value === null || value === undefined) {
    return "--";
  }

  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function formatRate(value) {
  if (value === null || value === undefined) {
    return "--";
  }

  return `${value.toFixed(1)}%`;
}

function getVisibleTrafficSeries(platformFilter) {
  if (platformFilter === "all") {
    return PLATFORM_TRAFFIC_SERIES;
  }

  return PLATFORM_TRAFFIC_SERIES.filter((series) => series.id === platformFilter);
}

function getTrafficTrendConfig(platformFilter) {
  if (platformFilter === "all") {
    return {
      dataKey: "totalTraffic",
      label: "Total Traffic",
      color: CHART_BRAND_COLORS.highlight,
      title: "Total Traffic Over Time",
      description: "Traffic across all connected channels for the selected reporting view.",
    };
  }

  const series = PLATFORM_TRAFFIC_SERIES.find((entry) => entry.id === platformFilter) || PLATFORM_TRAFFIC_SERIES[0];

  return {
    dataKey: series.dataKey,
    label: series.label,
    color: series.color,
    title: series.title,
    description: `${series.chartLabel} traffic trend for the selected reporting view.`,
  };
}

function buildTrafficTrendData(rows, platformFilter) {
  const config = getTrafficTrendConfig(platformFilter);

  return rows.map((row) => ({
    ...row,
    chartValue: row[config.dataKey] || 0,
  }));
}

function buildTrafficBreakdownData(platforms, platformFilter) {
  const platformLookup = new Map((platforms || []).map((platform) => [platform.id, platform]));
  const rows = PLATFORM_TRAFFIC_SERIES.map((series) => {
    const platform = platformLookup.get(series.payloadId);
    const value = platform?.windowTraffic || 0;

    return {
      id: series.id,
      name: series.chartLabel,
      value,
      color: series.color,
      dimmed: platformFilter !== "all" && platformFilter !== series.id,
    };
  }).filter((row) => row.value > 0 || platformFilter === row.id);

  const total = rows.reduce((sum, row) => sum + row.value, 0);

  return rows.map((row) => ({
    ...row,
    share: total > 0 ? (row.value / total) * 100 : 0,
  }));
}

function buildEngagementRateData(rows, platformFilter) {
  const visiblePlatforms =
    platformFilter === "all"
      ? SOCIAL_ENGAGEMENT_SERIES
      : SOCIAL_ENGAGEMENT_SERIES.filter((series) => series.id === platformFilter);

  return visiblePlatforms
    .map((series) => {
      const visits = rows.reduce((sum, row) => sum + (row[series.visitsKey] || 0), 0);
      const engagements = rows.reduce((sum, row) => sum + (row[series.engagementsKey] || 0), 0);

      return {
        id: series.id,
        name: series.label,
        engagementRate: visits > 0 ? (engagements / visits) * 100 : null,
        visits,
        engagements,
        color: series.color,
      };
    })
    .filter((row) => row.engagementRate !== null);
}

function ChartCard({ title, description, children, wide = false }) {
  return (
    <article className={`chart-card${wide ? " chart-card--wide" : ""}`}>
      <div className="chart-card__header">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      <div className="chart-card__body">{children}</div>
    </article>
  );
}

function ChartEmptyState({ message }) {
  return <div className="chart-card__empty">{message}</div>;
}

function MobileReportCard({ row, visibleColumns, statusById, platformFocusId, index }) {
  const summaryMetrics = MOBILE_SUMMARY_METRICS[platformFocusId] || MOBILE_SUMMARY_METRICS.all;
  const groupedColumns = visibleColumns.reduce((groups, column) => {
    if (column.key === "dateLabel" || column.group === "totals") {
      return groups;
    }

    if (!groups[column.group]) {
      groups[column.group] = [];
    }

    groups[column.group].push(column);
    return groups;
  }, {});
  const groupOrder = ["website", "linkedin", "instagram", "facebook", "x"].filter((group) => groupedColumns[group]?.length);

  return (
    <details className={`mobile-report-card mobile-report-card--${row.rowType}`} open={index === 0}>
      <summary className="mobile-report-card__summary">
        <div className="mobile-report-card__summary-head">
          <div>
            <span className="mobile-report-card__type">{MOBILE_ROW_TYPE_LABELS[row.rowType] || "Reporting Row"}</span>
            <strong className="mobile-report-card__date">{row.dateLabel}</strong>
          </div>
          <span className="mobile-report-card__toggle" aria-hidden="true">
            View
          </span>
        </div>

        <div className="mobile-report-card__stats">
          {summaryMetrics.map((metric) => {
            const metricValue = row[metric.key];
            const isTotalMetric = metric.key === "totalTraffic" || metric.key === "totalEngagements";
            const display = isTotalMetric
              ? { label: formatNumber(metricValue), placeholder: false }
              : getPlatformCellDisplay(
                  statusById,
                  TABLE_COLUMNS.find((column) => column.key === metric.key),
                  metricValue,
                );

            return (
              <div key={`${row.id}-${metric.key}`} className="mobile-report-stat">
                <span>{metric.label}</span>
                <strong className={display.placeholder ? "mobile-report-stat__placeholder" : ""}>{display.label}</strong>
              </div>
            );
          })}
        </div>
      </summary>

      <div className="mobile-report-card__body">
        {groupOrder.map((group) => (
          <section key={`${row.id}-${group}`} className="mobile-report-group">
            <h3>{MOBILE_GROUP_LABELS[group]}</h3>
            <div className="mobile-report-group__grid">
              {groupedColumns[group].map((column) => {
                const display = getPlatformCellDisplay(statusById, column, row[column.key]);

                return (
                  <div key={`${row.id}-${column.key}`} className="mobile-report-metric">
                    <span>{column.label}</span>
                    <strong className={display.placeholder ? "mobile-report-stat__placeholder" : ""}>
                      {display.label}
                    </strong>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </details>
  );
}

function EmptyState({ title, description }) {
  return (
    <div className="empty-state">
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}

function SelectField({ id, label, value, onChange, options }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M7 2a1 1 0 0 1 1 1v1h8V3a1 1 0 1 1 2 0v1h1a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h1V3a1 1 0 0 1 1-1Zm12 8H5v9h14v-9ZM6 6H5v2h14V6h-1v1a1 1 0 1 1-2 0V6H8v1a1 1 0 1 1-2 0V6Z"
        fill="currentColor"
      />
    </svg>
  );
}

function DatePickerField({ id, label, name, value, min, max, disabled, onChange }) {
  const inputRef = useRef(null);
  const labelId = `${id}-label`;
  const valueId = `${id}-value`;
  const displayValue = value ? formatShortDate(value) : "Select date";

  function openPicker() {
    if (disabled) {
      return;
    }

    const input = inputRef.current;

    if (!input) {
      return;
    }

    if (typeof input.showPicker === "function") {
      try {
        input.showPicker();
        return;
      } catch {
        // Ignore browsers that do not allow showPicker in all cases.
      }
    }

    input.focus();
  }

  function handleDateChange(event) {
    const nextValue = clampDateToAvailableRange(event.target.value, {
      startDate: min,
      endDate: max,
    });

    if (nextValue !== event.target.value) {
      event.target.value = nextValue;
    }

    onChange(nextValue);
  }

  return (
    <div className="field field--date">
      <span id={labelId}>{label}</span>
      <button
        type="button"
        className="date-trigger"
        aria-labelledby={`${labelId} ${valueId}`}
        disabled={disabled}
        onClick={openPicker}
      >
        <span id={valueId}>{displayValue}</span>
        <span className="date-trigger__icon">
          <CalendarIcon />
        </span>
      </button>
      <input
        ref={inputRef}
        id={id}
        className="date-native-input"
        type="date"
        name={name}
        value={value}
        min={min || undefined}
        max={max || undefined}
        autoComplete="off"
        data-lpignore="true"
        data-1p-ignore="true"
        data-bwignore="true"
        inputMode="none"
        disabled={disabled}
        tabIndex={-1}
        onInput={handleDateChange}
        onChange={handleDateChange}
      />
    </div>
  );
}

function SummaryStrip({ rangeLabel, totalTraffic, totalEngagement, trafficChange, lastUpdated }) {
  return (
    <section className="summary-strip" aria-label="Summary">
      <div className="summary-strip__item summary-strip__item--timeframe">{rangeLabel}</div>
      <div className="summary-strip__item">
        <span>Total Traffic</span>
        <strong>{totalTraffic}</strong>
      </div>
      <div className="summary-strip__item">
        <span>Total Engagement</span>
        <strong>{totalEngagement}</strong>
      </div>
      {trafficChange ? (
        <div className="summary-strip__item">
          <span>Traffic Change</span>
          <strong>{trafficChange}</strong>
        </div>
      ) : null}
      <div className="summary-strip__item summary-strip__item--meta">
        <span>Last Updated</span>
        <strong>{lastUpdated}</strong>
      </div>
    </section>
  );
}

function getIntervalLabel(interval) {
  if (interval === "month") {
    return "monthly";
  }

  if (interval === "year") {
    return "yearly";
  }

  return "weekly";
}

function getTableDescription(filters) {
  if (filters.dateRange === "allTime" && filters.granularity === "week") {
    return "Showing your full reporting history with weekly detail plus monthly and yearly summaries. Instagram Reach shows how many accounts saw your content, not profile visits.";
  }

  if (filters.granularity === "week") {
    return "Showing weekly detail with monthly summaries for the selected time period. Instagram Reach shows how many accounts saw your content, not profile visits.";
  }

  if (filters.granularity === "month") {
    return "Showing monthly summaries for the selected time period. Instagram Reach shows how many accounts saw your content, not profile visits.";
  }

  return "Showing yearly summaries for the selected time period. Instagram Reach shows how many accounts saw your content, not profile visits.";
}

function fetchDashboard(filters, interval, availableDataRange) {
  const query = buildDashboardQuery(filters, interval, availableDataRange);

  return fetch(`/api/dashboard?${query}`).then(async (response) => {
    if (!response.ok) {
      throw new Error(`We couldn't load the ${getIntervalLabel(interval)} view right now.`);
    }

    return response.json();
  });
}

function fetchAllTimePlatforms() {
  return fetch("/api/dashboard/platforms?interval=week&allTime=1").then(async (response) => {
    if (!response.ok) {
      throw new Error("We couldn't load the all-time traffic mix right now.");
    }

    return response.json();
  });
}

function isAudienceColumn(columnKey) {
  return columnKey.endsWith("Followers") || columnKey.endsWith("Following");
}

function getPlatformCellDisplay(statusById, column, value) {
  if (!column.platformId) {
    return {
      label: formatNumber(value),
      placeholder: false,
    };
  }

  if (statusById[column.platformId]?.status !== "connected") {
    return {
      label: "--",
      placeholder: true,
    };
  }

  if (value !== null && value !== undefined) {
    return {
      label: formatNumber(value),
      placeholder: false,
    };
  }

  if (column.key === "facebookFollowing") {
    return {
      label: "Not available",
      placeholder: true,
    };
  }

  if (isAudienceColumn(column.key)) {
    return {
      label: "Not available yet",
      placeholder: true,
    };
  }

  return {
    label: "--",
    placeholder: true,
  };
}

function getTrafficChangeLabel(change, granularity) {
  if (change === null || change === undefined) {
    return "";
  }

  const baseline = formatPercentChange(change);
  const comparisonPeriod =
    granularity === "month" ? "previous month" : granularity === "year" ? "previous year" : "previous week";

  return baseline.replace("previous period", comparisonPeriod);
}

export default function App() {
  const [filters, setFilters] = useState({
    dateRange: "allTime",
    granularity: "week",
    platform: "all",
    customStart: getMonthStartDateString(),
    customEnd: getTodayDateString(),
  });
  const [dashboards, setDashboards] = useState({});
  const [allTimePlatforms, setAllTimePlatforms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshState, setRefreshState] = useState("idle");
  const [refreshMessage, setRefreshMessage] = useState("");
  const [warnings, setWarnings] = useState([]);
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }

    return window.matchMedia("(max-width: 720px)").matches;
  });
  const availableDataRange = getDashboardAvailableDataRange(dashboards);

  useEffect(() => {
    if (typeof window === "undefined") {
      return undefined;
    }

    const mediaQuery = window.matchMedia("(max-width: 720px)");
    const updateMatch = (event) => {
      setIsMobile(event.matches);
    };

    setIsMobile(mediaQuery.matches);

    if (typeof mediaQuery.addEventListener === "function") {
      mediaQuery.addEventListener("change", updateMatch);
      return () => mediaQuery.removeEventListener("change", updateMatch);
    }

    mediaQuery.addListener(updateMatch);
    return () => mediaQuery.removeListener(updateMatch);
  }, []);

  function updateFilter(key, value) {
    setFilters((current) => {
      const nextValue =
        key === "customStart" || key === "customEnd"
          ? clampDateToAvailableRange(value, availableDataRange)
          : value;
      const next = {
        ...current,
        [key]: nextValue,
      };

      if ((key === "customStart" || key === "customEnd") && current.dateRange !== "custom") {
        next.dateRange = "custom";
      }

      return clampFiltersToAvailableRange(next, availableDataRange);
    });
  }

  async function loadDashboards() {
    const requestFilters = clampFiltersToAvailableRange(filters, availableDataRange);

    if (!isCustomRangeValid(requestFilters, availableDataRange)) {
      setWarnings(["Please choose dates within the available analytics data range."]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const intervals = ["week", "month", "year"];
    const results = await Promise.allSettled([
      ...intervals.map((interval) => fetchDashboard(requestFilters, interval, availableDataRange)),
      fetchAllTimePlatforms(),
    ]);
    const nextDashboards = {};
    const nextWarnings = [];

    results.forEach((result, index) => {
      if (index === intervals.length) {
        if (result.status === "fulfilled") {
          setAllTimePlatforms(result.value.platforms || []);
        } else {
          setAllTimePlatforms([]);
          nextWarnings.push(result.reason?.message || "We couldn't load the all-time traffic mix right now.");
        }

        return;
      }

      const interval = intervals[index];

      if (result.status === "fulfilled") {
        nextDashboards[interval] = result.value;
      } else {
        nextWarnings.push(result.reason?.message || `We couldn't load the ${getIntervalLabel(interval)} view right now.`);
      }
    });

    if (!Object.keys(nextDashboards).length) {
      setDashboards({});
      setAllTimePlatforms([]);
      setWarnings(nextWarnings);
      setError("We couldn't load the dashboard for this selection.");
      setLoading(false);
      return;
    }

    setDashboards(nextDashboards);
    setWarnings(nextWarnings);
    setLoading(false);
  }

  useEffect(() => {
    loadDashboards().catch((requestError) => {
      setError(requestError.message);
      setLoading(false);
    });
  }, [filters.dateRange, filters.customStart, filters.customEnd, availableDataRange.startDate, availableDataRange.endDate]);

  useEffect(() => {
    if (!availableDataRange.startDate && !availableDataRange.endDate) {
      return;
    }

    setFilters((current) => clampFiltersToAvailableRange(current, availableDataRange));
  }, [availableDataRange.startDate, availableDataRange.endDate]);

  async function handleRefresh() {
    setRefreshState("running");
    setRefreshMessage("");

    try {
      const response = await fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          days: dashboards.week?.meta?.syncWindowDays || 90,
        }),
      });

      if (response.status === 401) {
        throw new Error("This dashboard can't be refreshed from the browser right now.");
      }

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || `Refresh failed (${response.status})`);
      }

      await loadDashboards();
      setRefreshState("success");
      setRefreshMessage("Dashboard updated successfully.");
    } catch (requestError) {
      setRefreshState("error");
      setRefreshMessage(requestError.message);
    }
  }

  if (loading && !Object.keys(dashboards).length) {
    return (
      <div className="app-shell">
        <div className="app-shell__inner">
          <EmptyState
            title="Loading dashboard"
            description="Bringing in the latest website and social media results."
          />
        </div>
      </div>
    );
  }

  if (error && !Object.keys(dashboards).length) {
    return (
      <div className="app-shell">
        <div className="app-shell__inner">
          <EmptyState title="Dashboard unavailable" description={error} />
        </div>
      </div>
    );
  }

  const activePayload = dashboards[filters.granularity] || dashboards.week || dashboards.month || dashboards.year;
  const rangeLabel = getRangeLabel(filters, activePayload?.meta);
  const windowTotals = activePayload?.summary?.windowTotals || {};
  const status = activePayload?.status || {};
  const statusById = (status.platforms || []).reduce((lookup, platform) => {
    lookup[platform.id] = platform;
    return lookup;
  }, {});
  const hasWebsiteData = statusById.ga4?.status === "connected";
  const hasSocialData = ["linkedin", "instagram", "facebook", "x"].some(
    (platformId) => statusById[platformId]?.status === "connected",
  );
  const totalTraffic = hasWebsiteData || hasSocialData ? formatNumber(windowTotals.totalTraffic) : "--";
  const totalEngagement = hasSocialData ? formatNumber(windowTotals.totalEngagements) : "--";
  const trafficChange = getTrafficChangeLabel(activePayload?.summary?.changes?.totalTraffic, filters.granularity);
  const tableRows = buildTableRows(dashboards, filters.granularity, filters.dateRange);
  const visibleTableGroups = getVisibleTableGroups(filters.platform);
  const visibleColumns = TABLE_COLUMNS.filter((column) => visibleTableGroups.includes(column.group));
  const trendRows = decorateTrendRows(activePayload?.timeseries || [], filters.granularity, activePayload?.meta);
  const trafficTrendConfig = getTrafficTrendConfig(filters.platform);
  const trafficTrendData = buildTrafficTrendData(trendRows, filters.platform);
  const trafficChartSeries = getVisibleTrafficSeries(filters.platform);
  const trafficBreakdownData = buildTrafficBreakdownData(
    allTimePlatforms.length ? allTimePlatforms : activePayload?.platforms || [],
    filters.platform,
  );
  const engagementRateData = buildEngagementRateData(trendRows, filters.platform);
  const canShowInstagramChart = filters.platform === "all" || filters.platform === "instagram";
  const canShowWebsiteChart = filters.platform === "all" || filters.platform === "website";
  const chartHeights = {
    wide: isMobile ? 248 : 320,
    standard: isMobile ? 232 : 300,
  };
  const donutRadii = {
    inner: isMobile ? 52 : 68,
    outer: isMobile ? 86 : 108,
  };
  const lastUpdated = formatDateTime(status.lastSuccessfulSync);
  const rawDetailStartDate =
    filters.dateRange === "custom" ? filters.customStart : activePayload?.meta?.startDate || filters.customStart;
  const rawDetailEndDate =
    filters.dateRange === "custom" ? filters.customEnd : activePayload?.meta?.endDate || filters.customEnd;
  const detailStartDate = clampDateToAvailableRange(rawDetailStartDate, availableDataRange) || "";
  const detailEndDate = clampDateToAvailableRange(rawDetailEndDate, availableDataRange) || "";
  const availableDataMessage =
    availableDataRange.startDate && availableDataRange.endDate
      ? `Available data: ${formatLongDate(availableDataRange.startDate)} to ${formatLongDate(availableDataRange.endDate)}.`
      : "";
  const platformFocusLabel = PLATFORM_OPTIONS.find((option) => option.id === filters.platform)?.label || "All Platforms";

  return (
    <div className="app-shell">
      <div className="app-shell__inner">
        <header className="page-header">
          <div>
            <div className="page-header__brand">
              <img className="page-header__logo" src={gemLogo} alt="Green Energy Management Inc." />
            </div>
            <h1>Digital Performance Report</h1>
            <p>Website and social media performance in one place.</p>
          </div>

          <SummaryStrip
            rangeLabel={rangeLabel}
            totalTraffic={totalTraffic}
            totalEngagement={totalEngagement}
            trafficChange={trafficChange}
            lastUpdated={lastUpdated}
          />
        </header>

        <section className="toolbar" aria-label="Main filters">
          <div className="toolbar__filters">
            <SelectField
              id="viewBy"
              label="View By"
              value={filters.granularity}
              onChange={(value) => updateFilter("granularity", value)}
              options={GRANULARITY_OPTIONS}
            />
            <SelectField
              id="platform"
              label="Platform"
              value={filters.platform}
              onChange={(value) => updateFilter("platform", value)}
              options={PLATFORM_OPTIONS}
            />
          </div>
          <p className="toolbar__note">Choose a platform to narrow the table to the data you want to review.</p>
        </section>

        {loading && Object.keys(dashboards).length > 0 && (
          <div className="inline-message inline-message--neutral">Updating the dashboard for your selected dates.</div>
        )}

        {filters.dateRange === "custom" && !isCustomRangeValid(filters, availableDataRange) && (
          <div className="inline-message inline-message--warning">
            Please choose dates within the available analytics data range.
          </div>
        )}

        {refreshMessage && (
          <div className={`inline-message inline-message--${refreshState === "error" ? "error" : "success"}`}>
            {refreshMessage}
          </div>
        )}

        {error && <div className="inline-message inline-message--error">{error}</div>}

        {warnings.length > 0 && (
          <div className="inline-message inline-message--warning">{warnings.join(" ")}</div>
        )}

        <section className="charts-panel" aria-label="Performance charts">
          <div className="section-header">
            <div>
              <h2>Performance Charts</h2>
              <p>Visual trends for {rangeLabel.toLowerCase()} with the current platform focus applied.</p>
            </div>
            <div className="section-header__meta">
              <span>View By</span>
              <strong>{GRANULARITY_OPTIONS.find((option) => option.id === filters.granularity)?.label || "Weekly"}</strong>
            </div>
          </div>

          <ChartCard
            wide
            title={trafficTrendConfig.title}
            description={`${trafficTrendConfig.description} ${rangeLabel}.`}
          >
            {trafficTrendData.length ? (
              <ResponsiveContainer width="100%" height={chartHeights.wide}>
                <LineChart data={trafficTrendData} margin={{ top: 12, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(11, 35, 65, 0.08)" />
                  <XAxis
                    dataKey="axisLabel"
                    tickLine={false}
                    axisLine={false}
                    minTickGap={28}
                    stroke="#4F6279"
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={72}
                    stroke="#4F6279"
                    tickFormatter={formatCompactNumber}
                  />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    cursor={{ stroke: "#AEEA00", strokeOpacity: 0.25 }}
                    formatter={(value) => [formatNumber(value), trafficTrendConfig.label]}
                    labelFormatter={(_value, payload) => payload?.[0]?.payload?.periodLabel || rangeLabel}
                  />
                  <Line
                    type="monotone"
                    dataKey="chartValue"
                    name={trafficTrendConfig.label}
                    stroke={trafficTrendConfig.color}
                    strokeWidth={3}
                    dot={false}
                    activeDot={{ r: 5, fill: trafficTrendConfig.color, stroke: "#ffffff", strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmptyState message="No traffic trend is available for this selection yet." />
            )}
          </ChartCard>

          <div className="chart-grid">
            <ChartCard
              title="Traffic by Platform"
              description={`Traffic mix across ${rangeLabel.toLowerCase()} in the current ${getIntervalLabel(filters.granularity)} view.`}
            >
              {trendRows.length ? (
                <ResponsiveContainer width="100%" height={chartHeights.standard}>
                  <BarChart data={trendRows} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(11, 35, 65, 0.08)" />
                    <XAxis
                      dataKey="axisLabel"
                      tickLine={false}
                      axisLine={false}
                      minTickGap={24}
                      stroke="#4F6279"
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      width={68}
                      stroke="#4F6279"
                      tickFormatter={formatCompactNumber}
                    />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      formatter={(value, name) => [formatNumber(value), name]}
                      labelFormatter={(_value, payload) => payload?.[0]?.payload?.periodLabel || rangeLabel}
                    />
                    <Legend verticalAlign={isMobile ? "bottom" : "top"} height={isMobile ? 52 : 36} />
                    {trafficChartSeries.map((series) => (
                      <Bar
                        key={series.id}
                        dataKey={series.dataKey}
                        name={series.label}
                        stackId="traffic"
                        fill={series.color}
                        radius={[6, 6, 0, 0]}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <ChartEmptyState message="No platform traffic trend is available for this selection yet." />
              )}
            </ChartCard>

            <ChartCard
              title="Traffic Source Breakdown"
              description="All-time share of traffic by platform."
            >
              {trafficBreakdownData.length ? (
                <ResponsiveContainer width="100%" height={chartHeights.standard}>
                  <PieChart>
                    <Pie
                      data={trafficBreakdownData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={donutRadii.inner}
                      outerRadius={donutRadii.outer}
                      paddingAngle={2}
                    >
                      {trafficBreakdownData.map((entry) => (
                        <Cell
                          key={entry.id}
                          fill={entry.color}
                          fillOpacity={entry.dimmed ? 0.35 : 1}
                          stroke="#ffffff"
                          strokeWidth={2}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      formatter={(value, name, item) => [
                        `${formatNumber(value)} (${formatRate(item?.payload?.share)})`,
                        name,
                      ]}
                    />
                    <Legend verticalAlign="bottom" />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <ChartEmptyState message="No all-time traffic breakdown is available yet." />
              )}
            </ChartCard>

            <ChartCard
              title="Engagement Rate by Platform"
              description="Engagements divided by visits for channels with engagement data."
            >
              {engagementRateData.length ? (
                <ResponsiveContainer width="100%" height={chartHeights.standard}>
                  <BarChart data={engagementRateData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(11, 35, 65, 0.08)" />
                    <XAxis dataKey="name" tickLine={false} axisLine={false} stroke="#4F6279" />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      width={56}
                      stroke="#4F6279"
                      tickFormatter={(value) => formatRate(value)}
                    />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      formatter={(value) => [formatRate(value), "Engagement Rate"]}
                      labelFormatter={(value) => value}
                    />
                    <Bar dataKey="engagementRate" name="Engagement Rate" radius={[8, 8, 0, 0]}>
                      {engagementRateData.map((entry) => (
                        <Cell key={entry.id} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <ChartEmptyState message="Engagement rate is available for social channels with visits and engagement data." />
              )}
            </ChartCard>

            <ChartCard
              title="Instagram Reach vs Engagements"
              description={`Instagram performance trend for ${rangeLabel.toLowerCase()}.`}
            >
              {canShowInstagramChart && trendRows.length ? (
                <ResponsiveContainer width="100%" height={chartHeights.standard}>
                  <LineChart data={trendRows} margin={{ top: 12, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(11, 35, 65, 0.08)" />
                    <XAxis
                      dataKey="axisLabel"
                      tickLine={false}
                      axisLine={false}
                      minTickGap={24}
                      stroke="#4F6279"
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      width={68}
                      stroke="#4F6279"
                      tickFormatter={formatCompactNumber}
                    />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      formatter={(value, name) => [formatNumber(value), name]}
                      labelFormatter={(_value, payload) => payload?.[0]?.payload?.periodLabel || rangeLabel}
                    />
                    <Legend verticalAlign={isMobile ? "bottom" : "top"} height={isMobile ? 52 : 36} />
                    <Line
                      type="monotone"
                      dataKey="instagramVisits"
                      name="Instagram Reach"
                      stroke={CHART_BRAND_COLORS.instagram}
                      strokeWidth={3}
                      dot={false}
                      activeDot={{ r: 4 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="instagramEngagements"
                      name="Instagram Engagements"
                      stroke={CHART_BRAND_COLORS.instagramSecondary}
                      strokeWidth={3}
                      dot={false}
                      activeDot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <ChartEmptyState message="Choose All Platforms or Instagram to view this chart." />
              )}
            </ChartCard>

            <ChartCard
              title="Website PV vs Users"
              description={`Website traffic and users for ${rangeLabel.toLowerCase()}.`}
            >
              {canShowWebsiteChart && trendRows.length ? (
                <ResponsiveContainer width="100%" height={chartHeights.standard}>
                  <LineChart data={trendRows} margin={{ top: 12, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(11, 35, 65, 0.08)" />
                    <XAxis
                      dataKey="axisLabel"
                      tickLine={false}
                      axisLine={false}
                      minTickGap={24}
                      stroke="#4F6279"
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      width={68}
                      stroke="#4F6279"
                      tickFormatter={formatCompactNumber}
                    />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      formatter={(value, name) => [formatNumber(value), name]}
                      labelFormatter={(_value, payload) => payload?.[0]?.payload?.periodLabel || rangeLabel}
                    />
                    <Legend verticalAlign={isMobile ? "bottom" : "top"} height={isMobile ? 52 : 36} />
                    <Line
                      type="monotone"
                      dataKey="websitePageViews"
                      name="Website PV"
                      stroke={CHART_BRAND_COLORS.website}
                      strokeWidth={3}
                      dot={false}
                      activeDot={{ r: 4 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="websiteUsers"
                      name="Website Users"
                      stroke={CHART_BRAND_COLORS.websiteSecondary}
                      strokeWidth={3}
                      dot={false}
                      activeDot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <ChartEmptyState message="Choose All Platforms or Website to view this chart." />
              )}
            </ChartCard>
          </div>
        </section>

        <section className="report-panel" aria-label="Main reporting table">
          <div className="section-header">
            <div>
              <h2>Performance Table</h2>
              <p>{getTableDescription(filters)}</p>
            </div>
            <div className="section-header__meta">
              <span>Selected Platform</span>
              <strong>{platformFocusLabel}</strong>
            </div>
          </div>

          {!tableRows.length ? (
            <EmptyState
              title="No data available for this selection"
              description="Try another date range or update the dashboard."
            />
          ) : (
            <>
              <div className="report-mobile-hint">Tap a reporting period to view the full breakdown for that row.</div>

              <div className="mobile-report-list">
                {tableRows.map((row, index) => (
                  <MobileReportCard
                    key={row.id}
                    row={row}
                    visibleColumns={visibleColumns}
                    statusById={statusById}
                    platformFocusId={filters.platform}
                    index={index}
                  />
                ))}
              </div>

              <div className="table-wrap report-table-desktop">
                <table className="report-table">
                  <thead>
                    <tr>
                      {visibleColumns.map((column) => {
                        const className = [
                          column.sticky ? "report-table__sticky" : "",
                          column.key !== "dateLabel" ? "report-table__metric" : "",
                        ]
                          .filter(Boolean)
                          .join(" ");
                        return (
                          <th key={column.key} className={className}>
                            {column.label}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {tableRows.map((row) => (
                      <tr key={row.id} className={`report-table__row report-table__row--${row.rowType}`}>
                        {visibleColumns.map((column) => {
                          const className = [
                            column.sticky ? "report-table__sticky" : "",
                            column.key !== "dateLabel" ? "report-table__metric" : "",
                          ]
                            .filter(Boolean)
                            .join(" ");
                          if (column.key === "dateLabel") {
                            return (
                              <td key={`${row.id}-${column.key}`} className={className}>
                                {row.dateLabel}
                              </td>
                            );
                          }

                          const cellDisplay = getPlatformCellDisplay(statusById, column, row[column.key]);

                          return (
                            <td key={`${row.id}-${column.key}`} className={className}>
                              {cellDisplay.placeholder ? (
                                <span className="report-table__placeholder">{cellDisplay.label}</span>
                              ) : (
                                cellDisplay.label
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        <section className="detail-panel" aria-label="Detailed filters">
          <div className="section-header">
            <div>
              <h2>Custom View</h2>
              <p>Choose a custom date range or refine the dashboard for a closer look.</p>
            </div>
            <button
              type="button"
              className="refresh-button"
              onClick={handleRefresh}
              disabled={refreshState === "running"}
            >
              {refreshState === "running" ? "Updating..." : "Update Dashboard"}
            </button>
          </div>

          <div className="detail-grid">
            <SelectField
              id="detailDateRange"
              label="Date Range"
              value={filters.dateRange}
              onChange={(value) => updateFilter("dateRange", value)}
              options={DATE_RANGE_OPTIONS}
            />
            <DatePickerField
              id="detailStartDate"
              label="Start Date"
              name="report-start-date"
              value={detailStartDate}
              min={availableDataRange.startDate}
              max={availableDataRange.endDate}
              disabled={filters.dateRange !== "custom"}
              onChange={(value) => updateFilter("customStart", value)}
            />
            <DatePickerField
              id="detailEndDate"
              label="End Date"
              name="report-end-date"
              value={detailEndDate}
              min={availableDataRange.startDate}
              max={availableDataRange.endDate}
              disabled={filters.dateRange !== "custom"}
              onChange={(value) => updateFilter("customEnd", value)}
            />
            <SelectField
              id="detailViewBy"
              label="View By"
              value={filters.granularity}
              onChange={(value) => updateFilter("granularity", value)}
              options={GRANULARITY_OPTIONS}
            />
            <SelectField
              id="detailPlatform"
              label="Platform"
              value={filters.platform}
              onChange={(value) => updateFilter("platform", value)}
              options={PLATFORM_OPTIONS}
            />
          </div>

          {availableDataMessage && <p className="detail-note">{availableDataMessage}</p>}

          <p className="detail-note">
            Channels that are not available yet will appear as <strong>--</strong>. Choose a platform above to narrow
            the table to that channel.
          </p>
        </section>
      </div>
    </div>
  );
}
