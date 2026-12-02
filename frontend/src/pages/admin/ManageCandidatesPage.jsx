import { useEffect, useState } from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import api from "../../services/api";

export default function ManageCandidatesPage() {
  const [elections, setElections] = useState([]);
  const [selectedElection, setSelectedElection] = useState("");
  const [candidates, setCandidates] = useState([]);
  const [form, setForm] = useState({ name: "", party: "", symbol: "🗳️", image: "" });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get("/admin/elections").then(({ data }) => {
      setElections(data.elections);
      if (data.elections.length > 0) setSelectedElection(data.elections[0]._id);
    });
  }, []);

  const loadCandidates = (id) => {
    if (!id) return;
    api.get(`/elections/${id}`).then(({ data }) => setCandidates(data.candidates));
  };

  useEffect(() => {
    loadCandidates(selectedElection);
  }, [selectedElection]);

  const handleAdd = async (e) => {
    e.preventDefault();
    setError("");
    setMsg("");
    setLoading(true);
    try {
      const { data } = await api.post("/admin/candidates", {
        electionId: selectedElection,
        ...form
      });
      setMsg(`Candidate added on-chain! Tx: ${data.txHash}`);
      setForm({ name: "", party: "", symbol: "🗳️", image: "" });
      loadCandidates(selectedElection);
    } catch (err) {
      setError(err.response?.data?.message || "Could not add candidate");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout title="Manage Candidates">
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[#0d1424] border border-slate-800 p-6">
          <h2 className="font-semibold text-white mb-4">Add Candidate On-Chain</h2>
          {error && <div className="mb-3 p-3 rounded-xl bg-red-500/15 text-red-300 text-sm">{error}</div>}
          {msg && <div className="mb-3 p-3 rounded-xl bg-emerald-500/15 text-emerald-300 text-xs font-mono break-all">{msg}</div>}

          <form onSubmit={handleAdd} className="space-y-4">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Election</label>
              <select
                value={selectedElection}
                onChange={(e) => setSelectedElection(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#131d35] border border-slate-700 text-white"
              >
                {elections.map((el) => (
                  <option key={el._id} value={el._id}>
                    #{el.contractElectionId} — {el.title} ({el.status})
                  </option>
                ))}
              </select>
            </div>
            <input
              required
              placeholder="Candidate Full Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-[#131d35] border border-slate-700 text-white"
            />
            <input
              required
              placeholder="Party / Panel Name"
              value={form.party}
              onChange={(e) => setForm({ ...form, party: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-[#131d35] border border-slate-700 text-white"
            />
            <div className="grid grid-cols-3 gap-3">
              <input
                placeholder="Symbol (emoji)"
                value={form.symbol}
                onChange={(e) => setForm({ ...form, symbol: e.target.value })}
                className="px-4 py-2.5 rounded-xl bg-[#131d35] border border-slate-700 text-white"
              />
              <input
                placeholder="Profile Image URL (optional)"
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
                className="col-span-2 px-4 py-2.5 rounded-xl bg-[#131d35] border border-slate-700 text-white"
              />
            </div>

            <button
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white font-semibold disabled:opacity-60"
            >
              {loading ? "Recording on Blockchain..." : "Add Candidate"}
            </button>
          </form>
        </div>

        <div className="rounded-2xl bg-[#0d1424] border border-slate-800 p-6">
          <h2 className="font-semibold text-white mb-4">Registered Candidates ({candidates.length})</h2>
          <div className="space-y-3">
            {candidates.map((c) => (
              <div
                key={c.contractCandidateId}
                className="p-4 rounded-xl bg-[#131d35]/70 border border-slate-800 flex items-center gap-4"
              >
                <img src={c.image} alt={c.name} className="w-12 h-12 rounded-full border border-cyan-500/40" />
                <div className="flex-1">
                  <div className="font-semibold text-white">
                    {c.symbol} {c.name}
                  </div>
                  <div className="text-xs text-cyan-400">{c.party}</div>
                </div>
                <div className="text-xs font-mono text-slate-400">ID #{c.contractCandidateId}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
