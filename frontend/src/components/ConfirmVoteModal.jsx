import { ShieldCheck, Loader2, X } from "lucide-react";

export default function ConfirmVoteModal({ candidate, electionTitle, submitting, onConfirm, onClose }) {
  if (!candidate) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#131d35] border border-cyan-500/30 p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-cyan-400 font-semibold">
            <ShieldCheck className="w-5 h-5" />
            Confirm On-Chain Vote
          </div>
          {!submitting && (
            <button onClick={onClose} className="text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <p className="text-sm text-slate-300 mb-4">
          You are about to sign an immutable blockchain transaction for{" "}
          <span className="font-semibold text-white">{electionTitle}</span>. Once confirmed on-chain,
          your vote cannot be changed.
        </p>

        <div className="flex items-center gap-4 p-4 rounded-xl bg-[#0d1424] border border-slate-700/60 mb-6">
          <img
            src={candidate.image}
            alt={candidate.name}
            className="w-14 h-14 rounded-full object-cover border border-purple-500/50"
          />
          <div>
            <div className="font-bold text-white text-lg">
              {candidate.symbol} {candidate.name}
            </div>
            <div className="text-sm text-cyan-400">{candidate.party}</div>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            disabled={submitting}
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            disabled={submitting}
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 hover:opacity-90 text-white font-semibold flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Signing Tx...
              </>
            ) : (
              "Sign & Submit"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
