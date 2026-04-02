const PLATFORM_METADATA = {
  ga4: {
    id: "ga4",
    label: "Google Analytics 4",
    dashboardLabel: "Website",
    type: "website",
    availability: "live",
    accent: "#10b981",
    metrics: ["websitePageViews", "websiteUsers", "websiteSessions"],
    notes: "Reads daily page views, users, and sessions from the GA4 Data API.",
  },
  facebook: {
    id: "facebook",
    label: "Facebook",
    dashboardLabel: "Facebook",
    type: "social",
    availability: "live",
    accent: "#8b5cf6",
    metrics: ["platformVisits", "platformEngagements", "followers"],
    notes: "Reads page views, engagements, and follower counts from the Meta Graph API.",
  },
  instagram: {
    id: "instagram",
    label: "Instagram",
    dashboardLabel: "Instagram",
    type: "social",
    availability: "live",
    accent: "#f59e0b",
    metrics: ["platformVisits", "platformEngagements", "followers", "following"],
    notes: "Reads reach, profile counts, and official Instagram interaction insights when available from the Meta Graph API.",
  },
  linkedin: {
    id: "linkedin",
    label: "LinkedIn",
    dashboardLabel: "LinkedIn",
    type: "social",
    availability: "placeholder",
    accent: "#0ea5e9",
    metrics: ["platformVisits", "platformEngagements", "followers"],
    notes: "Pending company page verification and Community Management API access.",
  },
  x: {
    id: "x",
    label: "X / Twitter",
    dashboardLabel: "X",
    type: "social",
    availability: "placeholder",
    accent: "#f43f5e",
    metrics: ["platformVisits", "platformEngagements", "followers", "following"],
    notes: "Not connected in version 1 while API tier and cost are being evaluated.",
  },
};

function getDefaultPlatformStates() {
  return {
    ga4: {
      ...PLATFORM_METADATA.ga4,
      status: "needs_configuration",
      lastSync: null,
      lastError: null,
      note: "Set GA4 OAuth credentials and refresh token in .env to enable live sync.",
    },
    facebook: {
      ...PLATFORM_METADATA.facebook,
      status: "needs_configuration",
      lastSync: null,
      lastError: null,
      note: "Set the Meta page access token in .env to enable live sync.",
    },
    instagram: {
      ...PLATFORM_METADATA.instagram,
      status: "needs_configuration",
      lastSync: null,
      lastError: null,
      note: "Set the Meta page access token and Instagram business account ID in .env to enable live sync.",
    },
    linkedin: {
      ...PLATFORM_METADATA.linkedin,
      status: "pending_verification",
      lastSync: null,
      lastError: null,
      note: "Awaiting Super Admin page verification and LinkedIn Community Management API approval.",
    },
    x: {
      ...PLATFORM_METADATA.x,
      status: "pending_api_evaluation",
      lastSync: null,
      lastError: null,
      note: "Placeholder only for version 1. No API sync configured yet.",
    },
  };
}

module.exports = {
  PLATFORM_METADATA,
  getDefaultPlatformStates,
};
