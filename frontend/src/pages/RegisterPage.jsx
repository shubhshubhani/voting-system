import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useWallet } from "../context/WalletContext";

export default function RegisterPage() {
  const { register } = useAuth();
  const { account, connectWallet } = useWallet();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    voterId: "",
    walletAddress: ""
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleUseMetaMask = async () => {
    const addr = account || (await connectWallet());
    if (addr) setForm((prev) => ({ ...prev, walletAddress: addr }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await register(form);
      navigate("/voter");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#070b14] p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#0d1424] border border-slate-800 p-8 shadow-2xl">
        <h2 className="text-2xl font-bold text-white mb-1">Voter Registration</h2>
        <p className="text-sm text-slate-400 mb-6">Create your off-chain voter profile</p>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {[
            ["Full Name", "name", "text", "Priya Sharma"],
            ["Email Address", "email", "email", "priya@college.edu"],
            ["Voter / Roll ID", "voterId", "text", "BCA-2026-205"],
            ["Password", "password", "password", "Min 6 characters"]
          ].map(([label, key, type, placeholder]) => (
            <div key={key}>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">{label}</label>
              <input
                type={type}
                required
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                placeholder={placeholder}
                className="w-full px-4 py-2.5 rounded-xl bg-[#131d35] border border-slate-700 text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>
          ))}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-300">MetaMask Wallet (Optional)</label>
              <button
                type="button"
                onClick={handleUseMetaMask}
                className="text-xs text-cyan-400 hover:underline"
              >
                Auto-fill from MetaMask
              </button>
            </div>
            <input
              type="text"
              value={form.walletAddress}
              onChange={(e) => setForm({ ...form, walletAddress: e.target.value })}
              placeholder="0x..."
              className="w-full px-4 py-2.5 rounded-xl bg-[#131d35] border border-slate-700 text-white font-mono text-xs focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <button
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white font-semibold hover:opacity-90 transition disabled:opacity-60"
          >
            {submitting ? "Creating account..." : "Register Account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          Already registered?{" "}
          <Link to="/login" className="text-cyan-400 hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
