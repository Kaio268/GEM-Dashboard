async function sync() {
  return {
    platform: "linkedin",
    records: [],
    status: {
      status: "pending_verification",
      note: "LinkedIn is scaffolded but awaiting Super Admin verification and Community Management API access.",
      lastError: null,
      lastSync: null,
    },
  };
}

module.exports = {
  sync,
};
