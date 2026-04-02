import { useEffect, useRef, useState } from "react";
import gemLogo from "./assets/gem-logo.png";
import {
  buildDashboardQuery,
  buildTableRows,
  DATE_RANGE_OPTIONS,
  formatDateTime,
  formatNumber,
  formatPercentChange,
  formatShortDate,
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

function DatePickerField({ id, label, name, value, disabled, onChange }) {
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
        autoComplete="off"
        data-lpignore="true"
        data-1p-ignore="true"
        data-bwignore="true"
        inputMode="none"
        disabled={disabled}
        tabIndex={-1}
        onChange={(event) => onChange(event.target.value)}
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

function fetchDashboard(filters, interval) {
  const query = buildDashboardQuery(filters, interval);

  return fetch(`/api/dashboard?${query}`).then(async (response) => {
    if (!response.ok) {
      throw new Error(`We couldn't load the ${getIntervalLabel(interval)} view right now.`);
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshState, setRefreshState] = useState("idle");
  const [refreshMessage, setRefreshMessage] = useState("");
  const [warnings, setWarnings] = useState([]);

  function updateFilter(key, value) {
    setFilters((current) => {
      const next = {
        ...current,
        [key]: value,
      };

      if ((key === "customStart" || key === "customEnd") && current.dateRange !== "custom") {
        next.dateRange = "custom";
      }

      return next;
    });
  }

  async function loadDashboards() {
    if (!isCustomRangeValid(filters)) {
      setWarnings(["Please choose a valid start date and end date."]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const intervals = ["week", "month", "year"];
    const results = await Promise.allSettled(intervals.map((interval) => fetchDashboard(filters, interval)));
    const nextDashboards = {};
    const nextWarnings = [];

    results.forEach((result, index) => {
      const interval = intervals[index];

      if (result.status === "fulfilled") {
        nextDashboards[interval] = result.value;
      } else {
        nextWarnings.push(result.reason?.message || `We couldn't load the ${getIntervalLabel(interval)} view right now.`);
      }
    });

    if (!Object.keys(nextDashboards).length) {
      setDashboards({});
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
  }, [filters.dateRange, filters.customStart, filters.customEnd]);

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
  const lastUpdated = formatDateTime(status.lastSuccessfulSync);
  const detailStartDate =
    filters.dateRange === "custom" ? filters.customStart : activePayload?.meta?.startDate || filters.customStart;
  const detailEndDate =
    filters.dateRange === "custom" ? filters.customEnd : activePayload?.meta?.endDate || filters.customEnd;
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

        {filters.dateRange === "custom" && !isCustomRangeValid(filters) && (
          <div className="inline-message inline-message--warning">Please choose a valid start date and end date.</div>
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
            <div className="table-wrap">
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
              disabled={filters.dateRange !== "custom"}
              onChange={(value) => updateFilter("customStart", value)}
            />
            <DatePickerField
              id="detailEndDate"
              label="End Date"
              name="report-end-date"
              value={detailEndDate}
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

          <p className="detail-note">
            Channels that are not available yet will appear as <strong>--</strong>. Choose a platform above to narrow
            the table to that channel.
          </p>
        </section>
      </div>
    </div>
  );
}
