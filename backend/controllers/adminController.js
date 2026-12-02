const { validationResult } = require("express-validator");
const { ethers } = require("ethers");
const { pool } = require("../config/db");
const { getAdminContract, getReadContract } = require("../config/blockchain");
const { computeElectionStatus, formatUserRow, formatElectionRow } = require("../utils/helpers");

exports.createElection = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { title, description, startTime, endTime, adminWalletAddress } = req.body;
    if (!adminWalletAddress || !ethers.isAddress(adminWalletAddress)) {
      return res.status(400).json({ message: "Connected Admin MetaMask wallet is required." });
    }

    const contract = getAdminContract();
    const onChainAdmin = await contract.admin();
    if (onChainAdmin.toLowerCase() !== adminWalletAddress.trim().toLowerCase()) {
      return res.status(403).json({
        message: `Connected wallet (${adminWalletAddress}) is not the contract Admin (${onChainAdmin}). Switch to Hardhat Account #0 in MetaMask.`
      });
    }

    const startDate = new Date(startTime);
    const endDate = new Date(endTime);

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
      return res.status(400).json({ message: "End time must be strictly after start time" });
    }

    const startUnix = Math.floor(startDate.getTime() / 1000);
    const endUnix = Math.floor(endDate.getTime() / 1000);

    const tx = await contract.createElection(title.trim(), startUnix, endUnix);
    const receipt = await tx.wait();

    let contractElectionId = null;
    for (const log of receipt.logs) {
      try {
        const parsed = contract.interface.parseLog(log);
        if (parsed && parsed.name === "ElectionCreated") {
          contractElectionId = Number(parsed.args.electionId);
          break;
        }
      } catch (_) {}
    }
    if (!contractElectionId) {
      contractElectionId = Number(await contract.electionCount());
    }

    const status = computeElectionStatus(startDate, endDate);
    const { rows } = await pool.query(
      `INSERT INTO elections (title, description, start_time, end_time, contract_election_id, tx_hash, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [title.trim(), description.trim(), startDate.toISOString(), endDate.toISOString(), contractElectionId, receipt.hash, status]
    );

    res.status(201).json({ election: formatElectionRow(rows[0]), txHash: receipt.hash });
  } catch (err) {
    next(err);
  }
};

exports.getAdminElections = async (req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT * FROM elections ORDER BY created_at DESC");
    const contract = getReadContract();

    const elections = await Promise.all(
      rows.map(async (row) => {
        let onChainVotes = 0;
        let candidateCount = 0;
        try {
          const details = await contract.getElectionDetails(row.contract_election_id);
          onChainVotes = Number(details.totalVotes);
          candidateCount = Number(details.candidateCount);
        } catch (_) {}
        return formatElectionRow(row, { totalVotes: onChainVotes, candidateCount });
      })
    );

    res.json({ elections });
  } catch (err) {
    next(err);
  }
};

exports.addCandidate = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { electionId, name, party, symbol, image } = req.body;
    const { rows: eRows } = await pool.query("SELECT * FROM elections WHERE id = $1", [electionId]);
    if (eRows.length === 0) {
      return res.status(404).json({ message: "Election not found" });
    }
    const election = eRows[0];

    const contract = getAdminContract();
    const tx = await contract.addCandidate(election.contract_election_id, name.trim(), party.trim());
    const receipt = await tx.wait();

    let contractCandidateId = null;
    for (const log of receipt.logs) {
      try {
        const parsed = contract.interface.parseLog(log);
        if (parsed && parsed.name === "CandidateAdded") {
          contractCandidateId = Number(parsed.args.candidateId);
          break;
        }
      } catch (_) {}
    }

    const avatarUrl =
      image && image.trim()
        ? image.trim()
        : `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(name.trim())}`;

    const { rows: cRows } = await pool.query(
      `INSERT INTO candidates (name, party, symbol, image, election_id, contract_candidate_id, tx_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [name.trim(), party.trim(), (symbol || "🗳️").trim(), avatarUrl, election.id, contractCandidateId, receipt.hash]
    );

    res.status(201).json({ candidate: cRows[0], txHash: receipt.hash });
  } catch (err) {
    next(err);
  }
};

exports.getVoters = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      "SELECT id, name, email, voter_id, role, wallet_address, created_at FROM users WHERE role = 'voter' ORDER BY created_at DESC"
    );
    const contract = getReadContract();

    const voters = await Promise.all(
      rows.map(async (r) => {
        let onChainRegistered = false;
        if (r.wallet_address && ethers.isAddress(r.wallet_address)) {
          try {
            onChainRegistered = await contract.isRegisteredVoter(r.wallet_address);
          } catch (_) {}
        }
        return { ...formatUserRow(r), _id: r.id, onChainRegistered };
      })
    );

    res.json({ voters });
  } catch (err) {
    next(err);
  }
};

exports.registerVoterOnChain = async (req, res, next) => {
  try {
    const voterIdFromParam = req.params?.id;
    const { userId, walletAddress } = req.body;
    const targetUserId = userId || voterIdFromParam;

    const connectedAdminWallet = (
      req.headers["x-wallet-address"] ||
      req.body?.adminWalletAddress ||
      ""
    ).trim();

    if (!connectedAdminWallet || !ethers.isAddress(connectedAdminWallet)) {
      return res.status(400).json({
        message: "Admin MetaMask wallet must be connected before approving voter requests."
      });
    }

    let targetAddress = (walletAddress || "").trim();
    let existingUserRow = null;

    if (targetUserId) {
      const { rows: uRows } = await pool.query(
        "SELECT id, name, email, voter_id, role, wallet_address, created_at FROM users WHERE id = $1",
        [targetUserId]
      );
      if (uRows.length === 0) {
        return res.status(404).json({ message: "Voter not found" });
      }
      existingUserRow = uRows[0];
      if (!targetAddress) {
        targetAddress = (existingUserRow.wallet_address || "").trim();
      }
    }

    if (!ethers.isAddress(targetAddress)) {
      return res.status(400).json({ message: "Provide a valid Ethereum wallet address (0x...)" });
    }

    const contract = getAdminContract();
    const onChainAdmin = await contract.admin();
    if (onChainAdmin.toLowerCase() !== connectedAdminWallet.toLowerCase()) {
      return res.status(403).json({
        message: `Connected wallet (${connectedAdminWallet}) is not the contract Admin (${onChainAdmin}). Switch to Hardhat Account #0 in MetaMask.`
      });
    }

    const alreadyRegistered = await contract.isRegisteredVoter(targetAddress);
    let txHash = "";

    if (!alreadyRegistered) {
      const tx = await contract.registerVoter(targetAddress);
      const receipt = await tx.wait();
      txHash = receipt.hash;
    }

    let updatedUser = existingUserRow ? formatUserRow(existingUserRow) : null;
    if (targetUserId) {
      const { rows } = await pool.query(
        `UPDATE users
         SET wallet_address = $1
         WHERE id = $2
         RETURNING id, name, email, voter_id, role, wallet_address, created_at`,
        [targetAddress.toLowerCase(), targetUserId]
      );
      if (rows[0]) updatedUser = formatUserRow(rows[0]);
    }

    res.json({
      message: alreadyRegistered
        ? "Wallet was already registered on-chain"
        : "Voter wallet registered on blockchain",
      walletAddress: targetAddress.toLowerCase(),
      txHash,
      user: updatedUser
    });
  } catch (err) {
    next(err);
  }
};

exports.getAdminResults = async (req, res, next) => {
  try {
    const { rows: eRows } = await pool.query("SELECT * FROM elections ORDER BY created_at DESC");
    const contract = getReadContract();

    const results = await Promise.all(
      eRows.map(async (e) => {
        const { rows: dbCandidates } = await pool.query(
          "SELECT * FROM candidates WHERE election_id = $1",
          [e.id]
        );

        let onChainCandidates = [];
        let totalVotes = 0;
        try {
          const [cList, totalVotesBig] = await contract.getResults(e.contract_election_id);
          onChainCandidates = cList;
          totalVotes = Number(totalVotesBig);
        } catch (_) {
          // Election ID does not exist on current chain instance (e.g., Hardhat node restarted)
        }

        const mergedCandidates = onChainCandidates.map((c) => {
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

        return {
          electionId: e.id,
          contractElectionId: e.contract_election_id,
          title: e.title,
          status: computeElectionStatus(e.start_time, e.end_time),
          totalVotes,
          candidates: mergedCandidates
        };
      })
    );

    let onChainVoterCount = 0;
    try {
      onChainVoterCount = Number(await contract.registeredVoterCount());
    } catch (_) {}

    const totalVotesCast = results.reduce((sum, r) => sum + r.totalVotes, 0);

    res.json({
      summary: {
        totalElections: eRows.length,
        activeElections: results.filter((r) => r.status === "Active").length,
        registeredVotersOnChain: onChainVoterCount,
        totalVotesCast
      },
      results
    });
  } catch (err) {
    next(err);
  }
};