import { useEffect, useState } from "react";
import { Search, Blocks } from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import StatusBadge from "../components/StatusBadge";
import TxInspectorModal from "../components/TxInspectorModal";
import api from "../services/api";

export default function TransparencyPage() {
  const [transactions, setTransactions] = useState([]);
  const [contractInfo, setContractInfo] = useState(null);
  const [filterType, setFilterType] = useState("ALL");
  const [inspectedTx, setInspectedTx] = useState(null);

  useEffect(() => {
    api.get("/blockchain/transactions").then(({ data }) => {
      setTransactions(data.transactions);
      setContractInfo(data.contract);
    });
  }, []);

  const inspectTransaction = async (hash) => {
    const { data } = await api.get(`/blockchain/tx/${hash}`);
    setInspectedTx(data);
  };

  const visible =
    filterType === "ALL" ? transactions : transactions.filter((t) => t.type === filterType);

  return (
    <DashboardLayout title="Blockchain Transparency Explorer">
      {contractInfo && (
        <div className="rounded-2xl bg-[#0d1424] border border-cyan-500/30 p-5 mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Blocks className="w-6 h-6 text-cyan-400" />
            <div>
              <div className="text-xs text-slate-400">Deployed Voting.sol Contract Address</div>
              <div className="font-mono text-sm text-cyan-300 break-all">{contractInfo.address}</div>
            </div>
          </div>
          <div className="text-xs font-mono text-purple-300">
            Local Network Chain ID: {contractInfo.chainId}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 mb-5">
        {["ALL", "VoteCast", "ElectionCreated", "CandidateAdded", "VoterRegistered"].map((type) => (
          <button
            key={type}
            onClick={() => setFilterType(type)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
              filterType === type
                ? "bg-purple-600 text-white"
                : "bg-[#0d1424] text-slate-400 border border-slate-800 hover:text-white"
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      <div className="rounded-2xl bg-[#0d1424] border border-slate-800 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#131d35] text-slate-300 uppercase">
            <tr>
              <th className="px-4 py-3.5">Event</th>
              <th className="px-4 py-3.5">Tx Hash</th>
              <th className="px-4 py-3.5">Block</th>
              <th className="px-4 py-3.5">Election / Candidate</th>
              <th className="px-4 py-3.5">Commitment / Wallet</th>
              <th className="px-4 py-3.5">Timestamp</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5 text-right">Inspect</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {visible.map((tx, idx) => (
              <tr key={`${tx.txHash}-${idx}`} className="hover:bg-[#131d35]/50">
                <td className="px-4 py-3 font-semibold text-purple-300">{tx.type}</td>
                <td className="px-4 py-3 font-mono text-cyan-300">
                  {tx.txHash.slice(0, 14)}...{tx.txHash.slice(-6)}
                </td>
                <td className="px-4 py-3 font-mono">#{tx.blockNumber}</td>
                <td className="px-4 py-3 font-mono">
                  {tx.electionId ? `E#${tx.electionId}` : "-"}{" "}
                  {tx.candidateId ? `/ C#${tx.candidateId}` : ""}
                </td>
                <td className="px-4 py-3 font-mono text-slate-400">
                  {tx.voterCommitment
                    ? `${tx.voterCommitment.slice(0, 12)}...`
                    : tx.registeredWallet
                    ? `${tx.registeredWallet.slice(0, 10)}...`
                    : "-"}
                </td>
                <td className="px-4 py-3 text-slate-400">
                  {tx.timestamp ? new Date(tx.timestamp).toLocaleTimeString() : "-"}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={tx.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => inspectTransaction(tx.txHash)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#131d35] hover:bg-cyan-500/20 text-cyan-300 border border-slate-700"
                  >
                    <Search className="w-3 h-3" /> Details
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <TxInspectorModal details={inspectedTx} onClose={() => setInspectedTx(null)} />
    </DashboardLayout>
  );
}
