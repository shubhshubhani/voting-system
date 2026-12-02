import { X, Box, CheckCircle2 } from "lucide-react";

export default function TxInspectorModal({ details, onClose }) {
  if (!details) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-[#131d35] border border-purple-500/40 p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-700/60 pb-4 mb-4">
          <div className="flex items-center gap-2 text-cyan-400 font-semibold text-lg">
            <Box className="w-5 h-5" />
            Local Blockchain Transaction Inspector
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-sm">
          {[
            ["Transaction Hash", details.txHash],
            ["Status", details.status],
            ["Block Number", `#${details.blockNumber}`],
            ["Block Hash", details.blockHash],
            ["From (Signer)", details.from],
            ["To (Smart Contract)", details.to],
            ["Gas Used", `${details.gasUsed} units`],
            ["Timestamp", details.timestamp ? new Date(details.timestamp).toLocaleString() : "N/A"],
            ["Emitted Event Logs", details.logsCount]
          ].map(([label, value]) => (
            <div
              key={label}
              className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-2 border-b border-slate-800/70"
            >
              <span className="text-slate-400">{label}</span>
              <span className="sm:col-span-2 font-mono text-xs text-slate-100 break-all flex items-center gap-1.5">
                {label === "Status" && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                {value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
