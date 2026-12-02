import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, ShieldAlert, ArrowRight, Wallet } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import StatusBadge from "../../components/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { useWallet } from "../../context/WalletContext";
import api from "../../services/api";

export default function VoterDashboard() {
  const { user, refreshUser } = useAuth();
  const { account, connectWallet } = useWallet();
  const [elections, setElections] = useState([]);
  const [voterStatus, setVoterStatus] = useState({ isRegisteredOnChain: false, electionsStatus: [] });
  const [linkMsg, setLinkMsg] = useState("");

  const activeWallet = account || user?.walletAddress || "";

  useEffect(() => {
    api.get("/elections").then(({ data }) => setElections(data.elections));
  }, []);

  useEffect(() => {
    api
      .get(`/voters/status${activeWallet ? `?wallet=${activeWallet}` : ""}`)
      .then(({ data }) => setVoterStatus(data));
  }, [activeWallet]);

  const handleLinkWallet = async () => {
    const addr = account || (await connectWallet());
    if (!addr) return;
    await api.put("/voters/wallet", { walletAddress: addr });
    await refreshUser();
    setLinkMsg("Wallet linked to your profile. Ask Admin to approve it on-chain if not yet authorized.");
  };

  const getVotedFlag = (electionId) =>
    voterStatus.electionsStatus.find((s) => s.electionId === electionId)?.hasVoted || false;

  return (
    <DashboardLayout title={`Welcome, ${user?.name}`}>
      <div className="rounded-2xl bg-[#0d1424] border border-slate-800 p-5 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          {voterStatus.isRegisteredOnChain ? (
            <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
          )}
          <div>
            <div className="font-semibold text-white">
              {voterStatus.isRegisteredOnChain
                ? "Your MetaMask wallet is verified on-chain to vote"
                : "Wallet not yet authorized on the smart contract"}
            </div>
            <div className="text-xs text-slate-400 mt-0.5 font-mono">
              Active Wallet: {activeWallet || "Not connected"}
            </div>
            {linkMsg && <div className="text-xs text-cyan-400 mt-1">{linkMsg}</div>}
          </div>
        </div>

        {(!user?.walletAddress || (account && account.toLowerCase() !== user.walletAddress.toLowerCase())) && (
          <button
            onClick={handleLinkWallet}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shrink-0"
          >
            <Wallet className="w-4 h-4" />
            Save Connected Wallet to Profile
          </button>
        )}
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {elections.map((e) => {
          const voted = getVotedFlag(e._id);
          return (
            <div
              key={e._id}
              className="rounded-2xl bg-[#0d1424] border border-slate-800 p-6 flex flex-col justify-between hover:border-cyan-500/40 transition"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <StatusBadge status={e.status} />
                  {voted && (
                    <span className="text-xs font-semibold text-emerald-400">✓ Voted On-Chain</span>
                  )}
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{e.title}</h3>
                <p className="text-sm text-slate-400 mb-4">{e.description}</p>
                <div className="text-xs text-slate-500 space-y-1 mb-5">
                  <div>Starts: {new Date(e.startTime).toLocaleString()}</div>
                  <div>Ends: {new Date(e.endTime).toLocaleString()}</div>
                  <div className="text-cyan-400 font-medium">On-Chain Ballots: {e.totalVotes}</div>
                </div>
              </div>

              {e.status === "Active" ? (
                <Link
                  to={`/voter/vote/${e._id}`}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90"
                >
                  {voted ? "View Ballot Status" : "Enter Voting Booth"}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <Link
                  to={`/results?electionId=${e._id}`}
                  className="w-full py-2.5 rounded-xl bg-[#131d35] border border-slate-700 text-slate-200 text-sm font-medium text-center hover:border-cyan-400"
                >
                  {e.status === "Completed" ? "View Official Results" : "Preview Election"}
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </DashboardLayout>
  );
}
