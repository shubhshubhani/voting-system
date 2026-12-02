import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { CheckCircle2, AlertCircle, Wallet } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import StatusBadge from "../../components/StatusBadge";
import ConfirmVoteModal from "../../components/ConfirmVoteModal";
import { useWallet } from "../../context/WalletContext";
import api from "../../services/api";
import {
  castVoteOnChain,
  checkVoterEligibilityOnChain
} from "../../services/blockchainService";

export default function VotingPage() {
  const { id } = useParams();
  const { account, signer, isCorrectNetwork, connectWallet, switchToHardhatNetwork } = useWallet();

  const [election, setElection] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const [eligibility, setEligibility] = useState({ isRegistered: false, hasVoted: false });
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get(`/elections/${id}`).then(({ data }) => {
      setElection(data.election);
      setCandidates(data.candidates);
    });
  }, [id]);

  useEffect(() => {
    if (election && account && isCorrectNetwork) {
      checkVoterEligibilityOnChain(election.contractElectionId, account)
        .then(setEligibility)
        .catch(() => {});
    }
  }, [election, account, isCorrectNetwork, receipt]);

  const handleConfirmVote = async () => {
    setError("");
    setSubmitting(true);
    try {
      const txResult = await castVoteOnChain(
        signer,
        election.contractElectionId,
        selectedCandidate.contractCandidateId
      );
      setReceipt(txResult);
      setShowModal(false);
    } catch (err) {
      setError(err.reason || err.shortMessage || err.message || "Transaction rejected");
      setShowModal(false);
    } finally {
      setSubmitting(false);
    }
  };

  if (!election) {
    return <DashboardLayout title="Voting Booth">Loading ballot...</DashboardLayout>;
  }

  return (
    <DashboardLayout title="Decentralized Voting Booth">
      <div className="rounded-2xl bg-[#0d1424] border border-slate-800 p-6 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <h2 className="text-2xl font-bold text-white">{election.title}</h2>
          <StatusBadge status={election.status} />
        </div>
        <p className="text-sm text-slate-400">{election.description}</p>
      </div>

      {!account && (
        <div className="mb-6 p-4 rounded-xl bg-purple-500/15 border border-purple-500/40 flex items-center justify-between">
          <span className="text-sm text-purple-200">Connect MetaMask to verify eligibility and cast your vote.</span>
          <button
            onClick={connectWallet}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-600 text-white text-xs font-semibold"
          >
            <Wallet className="w-4 h-4" /> Connect MetaMask
          </button>
        </div>
      )}

      {account && !isCorrectNetwork && (
        <div className="mb-6 p-4 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-between">
          <span className="text-sm text-amber-200">Wrong network detected. Switch MetaMask to Hardhat Local (Chain ID 31337).</span>
          <button
            onClick={switchToHardhatNetwork}
            className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold"
          >
            Switch Network
          </button>
        </div>
      )}

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          {error}
        </div>
      )}

      {receipt && (
        <div className="mb-6 p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/40">
          <div className="flex items-center gap-2 text-emerald-400 font-bold text-lg mb-2">
            <CheckCircle2 className="w-6 h-6" /> Vote Recorded Permanently on Blockchain!
          </div>
          <div className="text-xs font-mono text-slate-300 space-y-1 break-all">
            <div>Transaction Hash: {receipt.txHash}</div>
            <div>Block Number: #{receipt.blockNumber}</div>
            <div>Gas Used: {receipt.gasUsed}</div>
          </div>
          <div className="mt-4 flex gap-3">
            <Link to={`/results?electionId=${id}`} className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold">
              View Live Tally
            </Link>
            <Link to="/transparency" className="px-4 py-2 rounded-lg bg-[#131d35] text-cyan-300 text-xs font-semibold">
              Inspect on Explorer
            </Link>
          </div>
        </div>
      )}

      {account && isCorrectNetwork && eligibility.hasVoted && !receipt && (
        <div className="mb-6 p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-sm">
          Smart contract confirms this wallet has already cast a ballot in this election. Double voting is blocked on-chain.
        </div>
      )}

      {account && isCorrectNetwork && !eligibility.isRegistered && (
        <div className="mb-6 p-4 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-sm">
          Connected wallet <span className="font-mono">{account}</span> is not registered on the smart contract yet. Ask the Administrator to approve it in Manage Voters.
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-6 mb-8">
        {candidates.map((c) => {
          const isSelected = selectedCandidate?.contractCandidateId === c.contractCandidateId;
          return (
            <button
              key={c.contractCandidateId}
              type="button"
              disabled={eligibility.hasVoted || election.status !== "Active"}
              onClick={() => setSelectedCandidate(c)}
              className={`text-left p-6 rounded-2xl border transition ${
                isSelected
                  ? "bg-purple-600/20 border-cyan-400 shadow-lg shadow-cyan-500/10"
                  : "bg-[#0d1424] border-slate-800 hover:border-slate-600"
              } disabled:opacity-60`}
            >
              <img
                src={c.image}
                alt={c.name}
                className="w-20 h-20 rounded-full object-cover border-2 border-purple-500/50 mb-4"
              />
              <div className="text-xl font-bold text-white">
                {c.symbol} {c.name}
              </div>
              <div className="text-sm text-cyan-400 mt-1">{c.party}</div>
              <div className="mt-4 text-xs text-slate-400">
                {isSelected ? "✓ Selected" : "Click to select"}
              </div>
            </button>
          );
        })}
      </div>

      <button
        disabled={
          !selectedCandidate ||
          !account ||
          !isCorrectNetwork ||
          !eligibility.isRegistered ||
          eligibility.hasVoted ||
          election.status !== "Active"
        }
        onClick={() => setShowModal(true)}
        className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white font-semibold shadow-lg hover:opacity-90 transition disabled:opacity-40 disabled:cursor-not-allowed"
      >
        Cast Vote via MetaMask
      </button>

      {showModal && (
        <ConfirmVoteModal
          candidate={selectedCandidate}
          electionTitle={election.title}
          submitting={submitting}
          onConfirm={handleConfirmVote}
          onClose={() => setShowModal(false)}
        />
      )}
    </DashboardLayout>
  );
}
