const { getReadContract, getProvider, getContractInfo } = require("../config/blockchain");

exports.getTransactions = async (req, res, next) => {
  try {
    const contract = getReadContract();
    const provider = getProvider();

    const [voteEvents, electionEvents, candidateEvents, voterEvents] = await Promise.all([
      contract.queryFilter(contract.filters.VoteCast(), 0, "latest"),
      contract.queryFilter(contract.filters.ElectionCreated(), 0, "latest"),
      contract.queryFilter(contract.filters.CandidateAdded(), 0, "latest"),
      contract.queryFilter(contract.filters.VoterRegistered(), 0, "latest")
    ]);

    const formatLog = async (log, type) => {
      const [block, receipt] = await Promise.all([
        provider.getBlock(log.blockNumber),
        provider.getTransactionReceipt(log.transactionHash)
      ]);

      const base = {
        type,
        txHash: log.transactionHash,
        blockNumber: log.blockNumber,
        timestamp: block ? new Date(Number(block.timestamp) * 1000).toISOString() : null,
        status: receipt && receipt.status === 1 ? "Confirmed" : "Failed",
        gasUsed: receipt ? receipt.gasUsed.toString() : "0",
        from: receipt ? receipt.from : ""
      };

      if (type === "VoteCast") {
        return {
          ...base,
          electionId: Number(log.args.electionId),
          candidateId: Number(log.args.candidateId),
          voterCommitment: log.args.voterCommitment
        };
      }
      if (type === "ElectionCreated") {
        return {
          ...base,
          electionId: Number(log.args.electionId),
          title: log.args.title
        };
      }
      if (type === "CandidateAdded") {
        return {
          ...base,
          electionId: Number(log.args.electionId),
          candidateId: Number(log.args.candidateId),
          name: log.args.name
        };
      }
      return {
        ...base,
        registeredWallet: log.args.voter
      };
    };

    const all = await Promise.all([
      ...voteEvents.map((l) => formatLog(l, "VoteCast")),
      ...electionEvents.map((l) => formatLog(l, "ElectionCreated")),
      ...candidateEvents.map((l) => formatLog(l, "CandidateAdded")),
      ...voterEvents.map((l) => formatLog(l, "VoterRegistered"))
    ]);

    all.sort((a, b) => b.blockNumber - a.blockNumber);
    res.json({ contract: getContractInfo(), transactions: all });
  } catch (err) {
    next(err);
  }
};

exports.getTransactionByHash = async (req, res, next) => {
  try {
    const provider = getProvider();
    const { hash } = req.params;
    const [tx, receipt] = await Promise.all([
      provider.getTransaction(hash),
      provider.getTransactionReceipt(hash)
    ]);

    if (!tx || !receipt) {
      return res.status(404).json({ message: "Transaction not found on local blockchain" });
    }

    const block = await provider.getBlock(receipt.blockNumber);

    res.json({
      txHash: tx.hash,
      blockNumber: receipt.blockNumber,
      blockHash: receipt.blockHash,
      from: tx.from,
      to: tx.to,
      nonce: tx.nonce,
      gasUsed: receipt.gasUsed.toString(),
      status: receipt.status === 1 ? "Confirmed" : "Reverted",
      timestamp: block ? new Date(Number(block.timestamp) * 1000).toISOString() : null,
      logsCount: receipt.logs.length
    });
  } catch (err) {
    next(err);
  }
};
