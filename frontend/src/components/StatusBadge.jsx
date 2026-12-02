export default function StatusBadge({ status }) {
  const styles = {
    Active: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    Upcoming: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
    Completed: "bg-purple-500/15 text-purple-300 border-purple-500/30",
    Confirmed: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-medium rounded-full border ${
        styles[status] || "bg-slate-700/40 text-slate-300 border-slate-600"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}
