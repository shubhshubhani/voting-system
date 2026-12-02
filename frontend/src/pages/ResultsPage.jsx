import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Trophy, Scale, AlertCircle } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell
} from "recharts";
import DashboardLayout from "../layouts/DashboardLayout";
import StatusBadge from "../components/StatusBadge";
import api from "../services/api";

const COLORS = ["#06b6d4", "#7c3aed", "#10b981", "#f59e0b", "#ec4899"];

export default function ResultsPage() {
  const [searchParams] = useSearchParams();
  const [elections, setElections] = useState([]);
  const [selectedId, setSelectedId] = useState(searchParams.get("electionId") || "");
  const [resultData, setResultData] = useState(null);
  const [chartType, setChartType] = useState("bar");

  useEffect(() => {
    api.get("/elections").then(({ data }) => {
      setElections(data.elections);
      if (!selectedId && data.elections.length > 0) {
        setSelectedId(data.elections[0]._id);
      }
    });
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    api.get(`/elections/${selectedId}/results`).then(({ data }) => setResultData(data));
  }, [selectedId]);

  const computeOutcome = (data) => {
    if (!data || !data.candidates || data.candidates.length === 0) {
      return { type: "EMPTY", leaders: [], maxVotes: 0 };
    }
    const sorted = [...data.candidates].sort((a, b) => b.voteCount - a.voteCount);
    const maxVotes = sorted[0].voteCount;
    if (maxVotes === 0) {
      return { type: "NO_VOTES", leaders: [], maxVotes: 0, sorted };
    }
    const leaders = sorted.filter((c) => c.voteCount === maxVotes);
    if (leaders.length > 1) {
      return { type: "TIE", leaders, maxVotes, sorted };
    }
    return { type: "WINNER", leaders, maxVotes, sorted };
  };

  const outcome = computeOutcome(resultData);
  const isCompleted = resultData?.election?.status === "Completed";

  return (
    <DashboardLayout title="Verifiable On-Chain Election Results">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-[#0d1424] border border-slate-700 text-white text-sm"
        >
          {elections.map((el) => (
            <option key={el._id} value={el._id}>
              {el.title} ({el.status})
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          {["bar", "pie"].map((t) => (
            <button
              key={t}
              onClick={() => setChartType(t)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold capitalize ${
                chartType === t
                  ? "bg-cyan-500 text-slate-950"
                  : "bg-[#131d35] text-slate-300 border border-slate-700"
              }`}
            >
              {t} Chart
            </button>
          ))}
        </div>
      </div>

      {resultData && (
        <>
          {/* Election Header */}
          <div className="rounded-2xl bg-[#0d1424] border border-slate-800 p-6 mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs text-cyan-400 font-mono mb-1">
                SOURCE: SMART CONTRACT STATE (Election #{resultData.election.contractElectionId})
              </div>
              <h2 className="text-2xl font-bold text-white">{resultData.election.title}</h2>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-xs text-slate-400">Total Votes Cast</div>
                <div className="text-2xl font-extrabold text-cyan-400">
                  {resultData.election.totalVotes}
                </div>
              </div>
              <StatusBadge status={resultData.election.status} />
            </div>
          </div>

          {/* Official Outcome / Winner Report Banner */}
          {outcome.type === "WINNER" && (
            <div
              className={`rounded-2xl p-6 mb-6 border flex flex-wrap items-center justify-between gap-4 ${
                isCompleted
                  ? "bg-gradient-to-r from-amber-500/15 via-purple-600/15 to-cyan-500/15 border-amber-400/50"
                  : "bg-[#0d1424] border-cyan-500/30"
              }`}
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
                  <Trophy className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                    {isCompleted ? "Official Election Winner" : "Current Frontrunner (Voting Open)"}
                  </div>
                  <div className="text-xl font-bold text-white mt-0.5">
                    {outcome.leaders[0].symbol} {outcome.leaders[0].name}{" "}
                    <span className="text-sm font-normal text-slate-300">
                      — {outcome.leaders[0].party}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {isCompleted
                      ? `Declared winner with ${outcome.leaders[0].voteCount} of ${resultData.election.totalVotes} total votes (${outcome.leaders[0].percentage}%).`
                      : `Currently leading with ${outcome.leaders[0].voteCount} votes (${outcome.leaders[0].percentage}%). Final winner is declared once the election ends.`}
                  </div>
                </div>
              </div>
              <span className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-amber-400/20 text-amber-300 border border-amber-400/40">
                {isCompleted ? "🏆 Winner" : "Leading"}
              </span>
            </div>
          )}

          {outcome.type === "TIE" && (
            <div className="rounded-2xl bg-purple-500/15 border border-purple-400/40 p-5 mb-6 flex items-center gap-4">
              <Scale className="w-6 h-6 text-purple-300 shrink-0" />
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-purple-300">
                  {isCompleted ? "Official Result: Tied Election" : "Current Status: Tied"}
                </div>
                <div className="text-sm text-white font-semibold mt-0.5">
                  {outcome.leaders.map((l) => `${l.symbol} ${l.name}`).join(" & ")} are tied at{" "}
                  {outcome.maxVotes} votes each.
                </div>
              </div>
            </div>
          )}

          {outcome.type === "NO_VOTES" && (
            <div className="rounded-2xl bg-slate-800/40 border border-slate-700 p-5 mb-6 flex items-center gap-3 text-sm text-slate-300">
              <AlertCircle className="w-5 h-5 text-slate-400 shrink-0" />
              {isCompleted
                ? "This election closed with 0 votes cast on-chain, so no winner was declared."
                : "No votes have been cast on-chain yet."}
            </div>
          )}

          {/* Charts & Ranked Candidate Breakdown */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-[#0d1424] border border-slate-800 p-6 h-80">
              <ResponsiveContainer width="100%" height="100%">
                {chartType === "bar" ? (
                  <BarChart data={resultData.candidates}>
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                    <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#0d1424", border: "1px solid #334155" }}
                    />
                    <Bar dataKey="voteCount" fill="#06b6d4" radius={[8, 8, 0, 0]} />
                  </BarChart>
                ) : (
                  <PieChart>
                    <Pie
                      data={resultData.candidates}
                      dataKey="voteCount"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      label
                    >
                      {resultData.candidates.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: "#0d1424", border: "1px solid #334155" }}
                    />
                  </PieChart>
                )}
              </ResponsiveContainer>
            </div>

            <div className="rounded-2xl bg-[#0d1424] border border-slate-800 p-6 space-y-4">
              <h3 className="font-semibold text-white">Candidate Standings</h3>
              {(outcome.sorted || resultData.candidates).map((c, idx) => {
                const isWinner =
                  outcome.type === "WINNER" &&
                  outcome.leaders[0].contractCandidateId === c.contractCandidateId;
                return (
                  <div
                    key={c.contractCandidateId}
                    className={`p-3 rounded-xl space-y-1.5 ${
                      isWinner ? "bg-amber-400/10 border border-amber-400/30" : ""
                    }`}
                  >
                    <div className="flex justify-between items-center text-sm gap-2">
                      <span className="font-medium text-white flex items-center gap-2">
                        <span>
                          {c.symbol} {c.name}{" "}
                          <span className="text-xs text-slate-400">({c.party})</span>
                        </span>
                        {isWinner && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-400/20 text-amber-300">
                            {isCompleted ? "Winner" : "Leading"}
                          </span>
                        )}
                      </span>
                      <span className="font-mono text-cyan-300 shrink-0">
                        {c.voteCount} votes ({c.percentage}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${c.percentage}%`,
                          backgroundColor: isWinner ? "#f59e0b" : COLORS[idx % COLORS.length]
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}