import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Wallet, AlertTriangle } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { useWallet } from "../../context/WalletContext";
import api from "../../services/api";

export default function CreateElectionPage() {
  const navigate = useNavigate();
  const { account, isCorrectNetwork, connectWallet, switchToHardhatNetwork } = useWallet();

  const [form, setForm] = useState({ title: "", description: "", startTime: "", endTime: "" });
  const [statusMsg, setStatusMsg] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setStatusMsg("");

    if (!account) {
      setError("Connect your Admin MetaMask wallet before creating an election.");
      return;
    }
    if (!isCorrectNetwork) {
      setError("Switch MetaMask to Hardhat Localhost (Chain ID 31337) first.");
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post("/admin/elections", {
        ...form,
        adminWalletAddress: account
      });
      setStatusMsg(`Election created on-chain! Tx Hash: ${data.txHash}`);
      setTimeout(() => navigate("/admin/candidates"), 1500);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create election");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout title="Create New Election">
      <div className="max-w-2xl rounded-2xl bg-[#0d1424] border border-slate-800 p-6">
        {!account && (
          <div className="mb-5 p-4 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-between gap-3">
            <span className="text-sm text-amber-200">
              Admin wallet not connected. Connect MetaMask to authorize election deployment.
            </span>
            <button
              type="button"
              onClick={connectWallet}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-600 text-white text-xs font-semibold shrink-0"
            >
              <Wallet className="w-4 h-4" /> Connect Wallet
            </button>
          </div>
        )}

        {account && !isCorrectNetwork && (
          <div className="mb-5 p-4 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-between gap-3">
            <span className="text-sm text-amber-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" /> Switch MetaMask to Chain ID 31337.
            </span>
            <button
              type="button"
              onClick={switchToHardhatNetwork}
              className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold shrink-0"
            >
              Switch Network
            </button>
          </div>
        )}

        {error && <div className="mb-4 p-3 rounded-xl bg-red-500/15 text-red-300 text-sm">{error}</div>}
        {statusMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-500/15 text-emerald-300 text-sm font-mono break-all">
            {statusMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-slate-300 mb-1.5">Election Title</label>
            <input
              required
              disabled={!account || !isCorrectNetwork}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., BCA Student Representative 2026"
              className="w-full px-4 py-2.5 rounded-xl bg-[#131d35] border border-slate-700 text-white disabled:opacity-50"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-300 mb-1.5">Description</label>
            <textarea
              required
              rows={3}
              disabled={!account || !isCorrectNetwork}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-[#131d35] border border-slate-700 text-white disabled:opacity-50"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-300 mb-1.5">Start Time</label>
              <input
                type="datetime-local"
                required
                disabled={!account || !isCorrectNetwork}
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-[#131d35] border border-slate-700 text-white disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1.5">End Time</label>
              <input
                type="datetime-local"
                required
                disabled={!account || !isCorrectNetwork}
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-[#131d35] border border-slate-700 text-white disabled:opacity-50"
              />
            </div>
          </div>

          <button
            disabled={loading || !account || !isCorrectNetwork}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white font-semibold hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {loading ? "Deploying to Blockchain..." : "Create Election On-Chain"}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}