const fs = require("fs");
const path = require("path");
const cors = require("cors");
const cron = require("node-cron");
const dotenv = require("dotenv");
const express = require("express");
const dashboardRoutes = require("./routes/dashboardRoutes");
const { runSync } = require("./services/syncService");

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const app = express();
const PORT = Number(process.env.PORT || 4000);
const frontendDistPath = path.resolve(__dirname, "../../frontend/dist");
const allowedOrigins = process.env.FRONTEND_ORIGIN
  ? process.env.FRONTEND_ORIGIN.split(",").map((origin) => origin.trim())
  : true;

app.use(
  cors({
    origin: allowedOrigins,
  }),
);
app.use(express.json());

app.get("/api/health", (_request, response) => {
  response.json({
    ok: true,
    service: "gem-analytics-dashboard",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/dashboard", dashboardRoutes);

app.post("/api/sync", async (request, response) => {
  const expectedToken = process.env.SYNC_API_KEY;
  const suppliedToken = request.get("x-sync-token");

  if (expectedToken && expectedToken !== suppliedToken) {
    response.status(401).json({
      ok: false,
      error: "Missing or invalid x-sync-token header.",
    });
    return;
  }

  try {
    const days = request.body?.days || request.query.days;
    const result = await runSync({ days, trigger: "api" });

    response.json({
      ok: true,
      result,
    });
  } catch (error) {
    response.status(500).json({
      ok: false,
      error: error.message || "Sync failed",
    });
  }
});

if (fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath));

  app.get("*", (request, response, next) => {
    if (request.path.startsWith("/api")) {
      next();
      return;
    }

    response.sendFile(path.join(frontendDistPath, "index.html"));
  });
}

app.listen(PORT, () => {
  console.log(`GEM dashboard backend listening on http://localhost:${PORT}`);
});

const cronExpression = process.env.SYNC_CRON || "0 */6 * * *";

if (cron.validate(cronExpression)) {
  cron.schedule(cronExpression, async () => {
    try {
      const summary = await runSync({ trigger: "schedule" });
      console.log("Scheduled sync complete:", JSON.stringify(summary, null, 2));
    } catch (error) {
      console.error("Scheduled sync failed:", error.message);
    }
  });
} else {
  console.warn(`Invalid SYNC_CRON expression skipped: ${cronExpression}`);
}

if (process.env.SYNC_ON_START !== "false") {
  runSync({ trigger: "startup" })
    .then((summary) => {
      console.log("Startup sync complete:", JSON.stringify(summary, null, 2));
    })
    .catch((error) => {
      console.error("Startup sync failed:", error.message);
    });
}
