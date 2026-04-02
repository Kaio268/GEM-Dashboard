const path = require("path");
const dotenv = require("dotenv");
const { runSync } = require("../services/syncService");

dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

function readDaysArg() {
  const daysArg = process.argv.find((argument) => argument.startsWith("--days="));

  if (!daysArg) {
    return undefined;
  }

  return daysArg.split("=")[1];
}

runSync({
  days: readDaysArg(),
  trigger: "command",
})
  .then((summary) => {
    console.log(JSON.stringify(summary, null, 2));
  })
  .catch((error) => {
    console.error(error.message || "Sync failed");
    process.exitCode = 1;
  });
