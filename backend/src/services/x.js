async function sync() {
  return {
    platform: "x",
    records: [],
    status: {
      status: "pending_api_evaluation",
      note: "X is a placeholder only in version 1 while API pricing and scope are evaluated.",
      lastError: null,
      lastSync: null,
    },
  };
}

module.exports = {
  sync,
};
