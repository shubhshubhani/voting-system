import { Link } from "react-router-dom";
import { ShieldCheck, Blocks, Lock, BarChart3, ArrowRight, CheckCircle2 } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100">
      <nav className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between border-b border-slate-800/70">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-cyan-500 flex items-center justify-center font-bold">
            BV
          </div>
          <span className="text-xl font-bold tracking-tight">BlockVote</span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/transparency" className="text-sm text-slate-300 hover:text-cyan-400 transition">
            Explorer
          </Link>
          <Link to="/results" className="text-sm text-slate-300 hover:text-cyan-400 transition">
            Results
          </Link>
          <Link
            to="/login"
            className="px-4 py-2 rounded-xl border border-slate-700 hover:border-cyan-400 text-sm font-medium transition"
          >
            Log In
          </Link>
          <Link
            to="/register"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-sm font-semibold hover:opacity-90 transition"
          >
            Register
          </Link>
        </div>
      </nav>

      <section className="max-w-7xl mx-auto px-6 py-20 text-center">
        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-300 text-xs font-semibold mb-6">
          <Blocks className="w-4 h-4" /> Ethereum Smart Contract Powered Voting
        </span>
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-tight">
          Transparent, Tamper-Evident{" "}
          <span className="bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
            Decentralized Elections
          </span>
        </h1>
        <p className="mt-6 text-slate-400 max-w-2xl mx-auto text-lg">
          Every cast ballot is signed via MetaMask and recorded permanently on a Solidity smart
          contract—eliminating double voting and database manipulation.
        </p>

        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link
            to="/register"
            className="px-7 py-3.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white font-semibold flex items-center gap-2 shadow-lg shadow-purple-600/25 hover:opacity-90 transition"
          >
            Register as Voter <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/login"
            className="px-7 py-3.5 rounded-xl bg-[#131d35] border border-slate-700 hover:border-cyan-500/50 text-white font-semibold transition"
          >
            Admin / Voter Login
          </Link>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-14 grid md:grid-cols-4 gap-6">
        {[
          ["1. Register & Link Wallet", "Create your voter account and bind your MetaMask wallet address."],
          ["2. On-Chain Approval", "Election admin verifies your Voter ID and registers your wallet on-chain."],
          ["3. Sign Ballot Transaction", "Select your candidate and cryptographically sign via MetaMask."],
          ["4. Public Verification", "Inspect confirmed transaction hashes and live smart-contract tallies."]
        ].map(([heading, text]) => (
          <div key={heading} className="p-6 rounded-2xl bg-[#0d1424] border border-slate-800">
            <CheckCircle2 className="w-6 h-6 text-cyan-400 mb-3" />
            <h3 className="font-semibold text-white mb-2">{heading}</h3>
            <p className="text-sm text-slate-400">{text}</p>
          </div>
        ))}
      </section>

      <section className="max-w-7xl mx-auto px-6 pb-20 grid md:grid-cols-3 gap-6">
        {[
          {
            icon: ShieldCheck,
            title: "One Wallet, One Vote",
            desc: "Solidity mappings reject duplicate ballots at the protocol level."
          },
          {
            icon: Lock,
            title: "Zero Plaintext PII On-Chain",
            desc: "Credentials stay off-chain in PostgreSQL with bcrypt; only minimal election state touches the ledger."
          },
          {
            icon: BarChart3,
            title: "Auditable Live Tallies",
            desc: "Results are fetched straight from Voting.sol—never fabricated in frontend state."
          }
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="p-6 rounded-2xl bg-[#131d35]/70 border border-slate-800/80">
            <Icon className="w-8 h-8 text-purple-400 mb-4" />
            <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
            <p className="text-sm text-slate-400">{desc}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
