import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Vote, Users, Activity, CheckCircle2, Trophy } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import StatusBadge from "../../components/StatusBadge";
import { useWallet } from "../../context/WalletContext";
import api from "../../services/api";

export default function AdminDashboard() {
  const [summary, setSummary] = useState({
    totalElections: 0,
    activeElections: 0,
    registeredVotersOnChain: 0,
    totalVotesCast: 0
  });
  const [elections, setElections] = useState([]);
  const [resultsById, setResultsById] = useState({});
  const [txs, setTxs] = useState([]);
  const { account } = useWallet();

  useEffect(() => {
    Promise.all([
      api.get("/admin/results"),
      api.get("/admin/elections"),
      api.get("/blockchain/transactions")
    ])
      .then(([resRes, elecRes, txRes]) => {
        setSummary(resRes.data.summary);
        setElections(elecRes.data.elections);
        setTxs(txRes.data.transactions.slice(0, 6));

        const map = {};
        for (const r of resRes.data.results) {
          map[r.electionId] = r;
        }
        setResultsById(map);
      })
      .catch((err) => console.error("Dashboard load error:", err));
  }, [account]);

  const getWinnerLabel = (election) => {
    const res = resultsById[election._id];
    if (!res || !res.candidates || res.candidates.length === 0) return null;
    const sorted = [...res.candidates].sort((a, b) => b.voteCount - a.voteCount);
    if (sorted[0].voteCount === 0) {
      return election.status === "Completed" ? "No votes cast" : null;
    }
    const leaders = sorted.filter((c) => c.voteCount === sorted[0].voteCount);
    if (leaders.length > 1) {
      return `Tied: ${leaders.map((l) => l.name).join(" & ")} (${sorted[0].voteCount} votes)`;
    }
    const prefix = election.status === "Completed" ? "Winner" : "Leading";
    return `${prefix}: ${leaders[0].name} (${leaders[0].voteCount} votes, ${leaders[0].percentage}%)`;
  };

  const cards = [
    { label: "Total Elections", value: summary.totalElections, icon: Vote, color: "text-purple-400" },
    { label: "Active Elections", value: summary.activeElections, icon: Activity, color: "text-emerald-400" },
    { label: "On-Chain Registered Voters", value: summary.registeredVotersOnChain, icon: Users, color: "text-cyan-400" },
    { label: "Total Votes Cast (On-Chain)", value: summary.totalVotesCast, icon: CheckCircle2, color: "text-amber-400" }
  ];

  return (
    <DashboardLayout title="Administrator Dashboard">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="p-5 rounded-2xl bg-[#0d1424] border border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-slate-400">{label}</span>
              <Icon className={`w-5 h-5 ${color}`} />
            </div>
            <div className="text-3xl font-bold text-white">{value}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[#0d1424] border border-slate-800 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">Elections</h2>
            <Link to="/admin/create-election" className="text-xs text-cyan-400 hover:underline">
              + New Election
            </Link>
          </div>
          <div className="space-y-3">
            {elections.map((e) => {
              const winnerText = getWinnerLabel(e);
              return (
                <div
                  key={e._id}
                  className="p-4 rounded-xl bg-[#131d35]/70 border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-medium text-white">{e.title}</div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Contract ID #{e.contractElectionId} • {e.totalVotes} votes
                    </div>
                    {winnerText && (
                      <div className="text-xs text-amber-300 font-medium mt-1.5 flex items-center gap-1.5">
                        <Trophy className="w-3.5 h-3.5 shrink-0" />
                        <span>{winnerText}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <StatusBadge status={e.status} />
                    <Link
                      to={`/results?electionId=${e._id}`}
                      className="text-xs text-cyan-400 hover:underline"
                    >
                      View Report →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl bg-[#0d1424] border border-slate-800 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">Recent Blockchain Transactions</h2>
            <Link to="/transparency" className="text-xs text-cyan-400 hover:underline">
              View Explorer
            </Link>
          </div>
          <div className="space-y-2.5">
            {txs.map((tx) => (
              <div
                key={tx.txHash + tx.type}
                className="p-3 rounded-xl bg-[#131d35]/70 border border-slate-800 flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-semibold text-purple-300">{tx.type}</span>
                  <div className="font-mono text-slate-400 mt-0.5">
                    {tx.txHash.slice(0, 18)}... • Block #{tx.blockNumber}
                  </div>
                </div>
                <StatusBadge status={tx.status} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}