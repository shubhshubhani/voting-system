function computeElectionStatus(startTime, endTime) {
  const now = Date.now();
  const start = new Date(startTime).getTime();
  const end = new Date(endTime).getTime();
  if (now < start) return "Upcoming";
  if (now > end) return "Completed";
  return "Active";
}

function formatUserRow(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    voterId: row.voter_id,
    role: row.role,
    walletAddress: row.wallet_address || "",
    createdAt: row.created_at
  };
}

function formatElectionRow(row, extras = {}) {
  return {
    _id: row.id,
    id: row.id,
    title: row.title,
    description: row.description,
    startTime: row.start_time,
    endTime: row.end_time,
    contractElectionId: row.contract_election_id,
    txHash: row.tx_hash,
    status: computeElectionStatus(row.start_time, row.end_time),
    createdAt: row.created_at,
    ...extras
  };
}

module.exports = { computeElectionStatus, formatUserRow, formatElectionRow };
