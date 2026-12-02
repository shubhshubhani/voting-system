import { useEffect, useState } from "react";
import { Wallet, AlertTriangle } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { useWallet } from "../../context/WalletContext";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";

export default function ManageVotersPage() {
  const [voters, setVoters] = useState([]);
  const [manualWallet, setManualWallet] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const { account, connectWallet } = useWallet();
  const { user } = useAuth();

  const normalizedConnected = (account || "").trim().toLowerCase();
  const expectedAdminWallet = (
    user?.walletAddress ||
    user?.wallet_address ||
    ""
  )
    .trim()
    .toLowerCase();

  const isWalletConnected = Boolean(normalizedConnected);
  const isAdminWalletMatch =
    isWalletConnected &&
    (!expectedAdminWallet || normalizedConnected === expectedAdminWallet);

  const loadVoters = () => {
    api
      .get("/admin/voters")
      .then(({ data }) => setVoters(data.voters || []))
      .catch((err) => setError(err.response?.data?.message || "Failed to load voters"));
  };

  useEffect(() => {
    loadVoters();
  }, []);

  const handleRegisterWallet = async (userId, walletAddress) => {
    setMsg("");
    setError("");

    if (!isWalletConnected) {
      setError("Connect your Admin MetaMask wallet before approving voter requests.");
      return;
    }
    if (!isAdminWalletMatch) {
      setError(
        `Connected wallet (${account}) does not match the registered Admin wallet (${expectedAdminWallet}).`
      );
      return;
    }

    const addr =
      walletAddress || prompt("Enter the voter's Ethereum wallet address (0x...):");
    if (!addr) return;

    try {
      const { data } = await api.post(
        "/admin/voters/register",
        { userId, walletAddress: addr, adminWalletAddress: account },
        { headers: { "x-wallet-address": account } }
      );
      setMsg(`${data.message} ${data.txHash ? `(Tx: ${data.txHash})` : ""}`);
      loadVoters();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to register voter on-chain");
    }
  };

  return (
    <DashboardLayout title="Manage & Authorize Voters">
      {!isWalletConnected && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm text-amber-200">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
            <span>
              Admin MetaMask wallet is disconnected. Connect your wallet to approve pending voter requests.
            </span>
          </div>
          <button
            type="button"
            onClick={connectWallet}
            className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-semibold text-xs flex items-center gap-2 hover:bg-amber-300"
          >
            <Wallet className="w-4 h-4" />
            Connect Admin Wallet
          </button>
        </div>
      )}

      {isWalletConnected && !isAdminWalletMatch && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-500/15 border border-rose-400/40 text-sm text-rose-200">
          Wrong wallet connected (<code>{account}</code>). Switch MetaMask to the Admin wallet (
          <code>{expectedAdminWallet}</code>) to approve voters.
        </div>
      )}

      {msg && (
        <div className="mb-4 p-3 rounded-xl bg-emerald-500/15 text-emerald-300 text-xs font-mono break-all">
          {msg}
        </div>
      )}
      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-500/15 text-red-300 text-sm">
          {error}
        </div>
      )}

      <div className="rounded-2xl bg-[#0d1424] border border-slate-800 p-5 mb-6 flex flex-col sm:flex-row gap-3">
        <input
          placeholder="Directly whitelist any Hardhat/MetaMask wallet address (0x...)"
          value={manualWallet}
          onChange={(e) => setManualWallet(e.target.value)}
          className="flex-1 px-4 py-2.5 rounded-xl bg-[#131d35] border border-slate-700 text-white font-mono text-xs"
        />
        <button
          type="button"
          disabled={!isAdminWalletMatch}
          onClick={() => {
            handleRegisterWallet(null, manualWallet);
            setManualWallet("");
          }}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Register Wallet On-Chain
        </button>
      </div>

      <div className="rounded-2xl bg-[#0d1424] border border-slate-800 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#131d35] text-slate-300 text-xs uppercase">
            <tr>
              <th className="px-5 py-3.5">Voter</th>
              <th className="px-5 py-3.5">Voter ID</th>
              <th className="px-5 py-3.5">Wallet Address</th>
              <th className="px-5 py-3.5">Blockchain Status</th>
              <th className="px-5 py-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {voters.map((v) => {
              const rowId = v._id || v.id;
              const linkedWallet = v.walletAddress || v.wallet_address;
              return (
                <tr key={rowId} className="hover:bg-[#131d35]/40">
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-white">{v.name}</div>
                    <div className="text-xs text-slate-400">{v.email}</div>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs">{v.voterId || v.voter_id}</td>
                  <td className="px-5 py-3.5 font-mono text-xs text-cyan-300">
                    {linkedWallet || "Not linked"}
                  </td>
                  <td className="px-5 py-3.5">
                    {v.onChainRegistered ? (
                      <span className="px-2.5 py-1 rounded-full text-xs bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                        Authorized On-Chain
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full text-xs bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        Pending Approval
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {!v.onChainRegistered && (
                      <button
                        type="button"
                        disabled={!isAdminWalletMatch}
                        onClick={() => handleRegisterWallet(rowId, linkedWallet)}
                        className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Approve On-Chain
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
}