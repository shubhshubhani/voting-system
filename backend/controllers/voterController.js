const { ethers } = require("ethers");
const { pool } = require("../config/db");
const { getReadContract } = require("../config/blockchain");
const { computeElectionStatus, formatElectionRow, formatUserRow } = require("../utils/helpers");

exports.getElections = async (req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT * FROM elections ORDER BY start_time DESC");
    const contract = getReadContract();

    const elections = await Promise.all(
      rows.map(async (row) => {
        let totalVotes = 0;
        let candidateCount = 0;
        try {
          const details = await contract.getElectionDetails(row.contract_election_id);
          totalVotes = Number(details.totalVotes);
          candidateCount = Number(details.candidateCount);
        } catch (_) {}
        return formatElectionRow(row, { totalVotes, candidateCount });
      })
    );

    res.json({ elections });
  } catch (err) {
    next(err);
  }
};

exports.getElectionById = async (req, res, next) => {
  try {
    const { rows: eRows } = await pool.query("SELECT * FROM elections WHERE id = $1", [req.params.id]);
    if (eRows.length === 0) {
      return res.status(404).json({ message: "Election not found" });
    }
    const electionRow = eRows[0];

    const { rows: dbCandidates } = await pool.query(
      "SELECT * FROM candidates WHERE election_id = $1 ORDER BY contract_candidate_id ASC",
      [electionRow.id]
    );
    const contract = getReadContract();
    const [onChainCandidates, totalVotesBig] = await contract.getResults(electionRow.contract_election_id);

    const candidates = onChainCandidates.map((c) => {
      const meta = dbCandidates.find((m) => m.contract_candidate_id === Number(c.id));
      return {
        _id: meta?.id || String(c.id),
        contractCandidateId: Number(c.id),
        name: c.name,
        party: c.party,
        symbol: meta?.symbol || "🗳️",
        image: meta?.image || `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(c.name)}`,
        voteCount: Number(c.voteCount)
      };
    });

    res.json({
      election: formatElectionRow(electionRow, { totalVotes: Number(totalVotesBig) }),
      candidates
    });
  } catch (err) {
    next(err);
  }
};

exports.getElectionResults = async (req, res, next) => {
  try {
    const { rows: eRows } = await pool.query("SELECT * FROM elections WHERE id = $1", [req.params.id]);
    if (eRows.length === 0) {
      return res.status(404).json({ message: "Election not found" });
    }
    const electionRow = eRows[0];

    const { rows: dbCandidates } = await pool.query(
      "SELECT * FROM candidates WHERE election_id = $1",
      [electionRow.id]
    );
    const contract = getReadContract();
    const [onChainCandidates, totalVotesBig] = await contract.getResults(electionRow.contract_election_id);
    const totalVotes = Number(totalVotesBig);

    const candidates = onChainCandidates.map((c) => {
      const meta = dbCandidates.find((m) => m.contract_candidate_id === Number(c.id));
      const votes = Number(c.voteCount);
      return {
        contractCandidateId: Number(c.id),
        name: c.name,
        party: c.party,
        symbol: meta?.symbol || "🗳️",
        image: meta?.image || "",
        voteCount: votes,
        percentage: totalVotes > 0 ? Number(((votes / totalVotes) * 100).toFixed(2)) : 0
      };
    });

    res.json({
      source: "blockchain-smart-contract",
      election: {
        id: electionRow.id,
        contractElectionId: electionRow.contract_election_id,
        title: electionRow.title,
        description: electionRow.description,
        startTime: electionRow.start_time,
        endTime: electionRow.end_time,
        status: computeElectionStatus(electionRow.start_time, electionRow.end_time),
        totalVotes
      },
      candidates
    });
  } catch (err) {
    next(err);
  }
};

exports.getVoterStatus = async (req, res, next) => {
  try {
    const wallet = (req.query.wallet || req.user.walletAddress || "").trim();
    const contract = getReadContract();
    const { rows: elections } = await pool.query("SELECT * FROM elections ORDER BY start_time DESC");

    if (!wallet || !ethers.isAddress(wallet)) {
      return res.json({
        walletAddress: "",
        isRegisteredOnChain: false,
        electionsStatus: []
      });
    }

    const isRegisteredOnChain = await contract.isRegisteredVoter(wallet);

    const electionsStatus = await Promise.all(
      elections.map(async (e) => {
        let voted = false;
        try {
          voted = await contract.hasVoted(e.contract_election_id, wallet);
        } catch (_) {}
        return {
          electionId: e.id,
          contractElectionId: e.contract_election_id,
          title: e.title,
          status: computeElectionStatus(e.start_time, e.end_time),
          hasVoted: voted
        };
      })
    );

    res.json({
      walletAddress: wallet.toLowerCase(),
      isRegisteredOnChain,
      electionsStatus
    });
  } catch (err) {
    next(err);
  }
};

exports.linkWallet = async (req, res, next) => {
  try {
    const { walletAddress } = req.body;
    if (!walletAddress || !ethers.isAddress(walletAddress)) {
      return res.status(400).json({ message: "Invalid Ethereum wallet address" });
    }

    const normalized = walletAddress.toLowerCase();
    const dup = await pool.query(
      "SELECT id FROM users WHERE wallet_address = $1 AND id <> $2",
      [normalized, req.user.id]
    );
    if (dup.rows.length > 0) {
      return res.status(409).json({ message: "This MetaMask wallet is already bound to another user" });
    }

    const { rows } = await pool.query(
      `UPDATE users SET wallet_address = $1 WHERE id = $2
       RETURNING id, name, email, voter_id, role, wallet_address, created_at`,
      [normalized, req.user.id]
    );

    res.json({ user: formatUserRow(rows[0]) });
  } catch (err) {
    next(err);
  }
};
