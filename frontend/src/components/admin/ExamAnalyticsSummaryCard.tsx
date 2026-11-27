import { useEffect, useState } from "react";
import { api } from "../../api/client";
import type { ExamLiveAnalyticsResponse } from "../../types";

interface Props {
  examId: number;
}

export default function ExamAnalyticsSummaryCard({ examId }: Props) {
  const [data, setData] = useState<ExamLiveAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAllTop, setShowAllTop] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  async function fetchAnalytics() {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<ExamLiveAnalyticsResponse>(
        `/api/admin/exams/${examId}/analytics-summary`,
        "admin"
      );
      setData(res);
      setLastUpdated(new Date());
    } catch (err: any) {
      setError(err?.message || "Failed to load live exam analytics.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchAnalytics();
  }, [examId]);

  if (loading && !data) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs animate-pulse">
        <div className="flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-semibold text-slate-600">
            Calculating live attendance, language popularity, and top student metrics...
          </span>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return null; // Gracefully degrade without breaking the report tab
  }

  if (!data) return null;

  const topList = showAllTop
    ? data.topCompletedStudents
    : data.topCompletedStudents.slice(0, 5);

  const getLanguageColor = (lang: string) => {
    const l = lang.toLowerCase();
    if (l.includes("python")) return "bg-blue-500 text-blue-100 border-blue-400";
    if (l.includes("java") && !l.includes("script")) return "bg-orange-500 text-orange-100 border-orange-400";
    if (l.includes("c++") || l.includes("cpp")) return "bg-sky-500 text-sky-100 border-sky-400";
    if (l === "c") return "bg-slate-600 text-slate-100 border-slate-500";
    if (l.includes("script") || l.includes("js")) return "bg-yellow-500 text-yellow-950 border-yellow-400";
    return "bg-indigo-500 text-indigo-100 border-indigo-400";
  };

  const getLanguageIcon = (lang: string) => {
    const l = lang.toLowerCase();
    if (l.includes("python")) return "🐍";
    if (l.includes("java") && !l.includes("script")) return "☕";
    if (l.includes("c++") || l.includes("cpp")) return "⚡";
    if (l === "c") return "⚙️";
    if (l.includes("script") || l.includes("js")) return "📜";
    return "💻";
  };

  return (
    <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border border-indigo-800/60 rounded-2xl p-5 text-white shadow-lg space-y-5">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-indigo-900/80 pb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-black uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
            <span>📈</span> Live Exam Participation &amp; Analytics
          </span>
          <span className="text-[11px] text-slate-400 font-mono">
            &bull; Updated {lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
          </span>
        </div>
        <button
          onClick={fetchAnalytics}
          disabled={loading}
          className="text-xs bg-indigo-900/60 hover:bg-indigo-800 active:bg-indigo-950 border border-indigo-700/60 text-indigo-200 font-bold px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 self-start sm:self-auto disabled:opacity-50"
          title="Refresh analytics data"
        >
          <span className={loading ? "animate-spin" : ""}>🔄</span>
          <span>{loading ? "Refreshing…" : "Refresh"}</span>
        </button>
      </div>

      {/* 3 Metric Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* CARD 1: Attendance Breakdown */}
        <div className="bg-slate-950/60 border border-indigo-900/50 rounded-xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span className="font-semibold uppercase tracking-wider flex items-center gap-1 text-slate-300">
                <span>👥</span> Attendance
              </span>
              <span className="font-bold font-mono text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800/60">
                {data.attendanceRate}% Attended
              </span>
            </div>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-3xl font-black text-white font-mono">{data.totalAttended}</span>
              <span className="text-xs text-slate-400 font-medium">/ {data.totalAssigned} assigned students</span>
            </div>

            {/* Segmented Progress Bar */}
            <div className="w-full bg-slate-800 h-2.5 rounded-full mt-3 overflow-hidden flex">
              <div
                style={{ width: `${data.totalAssigned > 0 ? (data.totalCompleted / data.totalAssigned) * 100 : 0}%` }}
                className="bg-emerald-500 h-full transition-all duration-500"
                title={`${data.totalCompleted} Completed`}
              />
              <div
                style={{ width: `${data.totalAssigned > 0 ? (data.totalInProgress / data.totalAssigned) * 100 : 0}%` }}
                className="bg-blue-500 h-full transition-all duration-500"
                title={`${data.totalInProgress} In Progress`}
              />
              <div
                style={{ width: `${data.totalAssigned > 0 ? (data.totalNotStarted / data.totalAssigned) * 100 : 0}%` }}
                className="bg-slate-700 h-full transition-all duration-500"
                title={`${data.totalNotStarted} Not Started`}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-800/80 text-center text-xs">
            <div className="bg-slate-900/80 p-1.5 rounded-lg border border-slate-800">
              <div className="text-[10px] text-emerald-400 font-bold uppercase">Completed</div>
              <div className="text-sm font-bold text-white font-mono mt-0.5">{data.totalCompleted}</div>
            </div>
            <div className="bg-slate-900/80 p-1.5 rounded-lg border border-slate-800">
              <div className="text-[10px] text-blue-400 font-bold uppercase">In-Progress</div>
              <div className="text-sm font-bold text-white font-mono mt-0.5">{data.totalInProgress}</div>
            </div>
            <div className="bg-slate-900/80 p-1.5 rounded-lg border border-slate-800">
              <div className="text-[10px] text-slate-400 font-bold uppercase">Not Started</div>
              <div className="text-sm font-bold text-white font-mono mt-0.5">{data.totalNotStarted}</div>
            </div>
          </div>
        </div>

        {/* CARD 2: Programming Languages Mostly Used */}
        <div className="bg-slate-950/60 border border-indigo-900/50 rounded-xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span className="font-semibold uppercase tracking-wider flex items-center gap-1 text-slate-300">
                <span>💻</span> Most Used Language
              </span>
              <span className="text-[11px] text-slate-400 font-mono">
                {data.totalCodeSubmissions} code submissions
              </span>
            </div>

            <div className="mt-2 flex items-center gap-2">
              <span className="text-2xl">
                {getLanguageIcon(data.mostlyUsedLanguage)}
              </span>
              <span className="text-xl font-black text-amber-300 font-mono">
                {data.mostlyUsedLanguage}
              </span>
            </div>

            {/* Language Breakdown Bars */}
            <div className="mt-3 space-y-2">
              {data.languageBreakdown.length > 0 ? (
                data.languageBreakdown.slice(0, 4).map((item) => (
                  <div key={item.language} className="space-y-0.5">
                    <div className="flex justify-between items-center text-[11px] text-slate-300 font-mono">
                      <span className="font-bold flex items-center gap-1">
                        <span>{getLanguageIcon(item.language)}</span>
                        <span>{item.language}</span>
                      </span>
                      <span className="text-slate-400">
                        {item.count} <span className="text-slate-500">({item.percentage}%)</span>
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${item.percentage}%` }}
                        className="bg-indigo-400 h-full rounded-full transition-all duration-500"
                      />
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500 italic py-2">
                  No coding submissions have been made yet.
                </p>
              )}
            </div>
          </div>

          {data.languageBreakdown.length > 4 && (
            <div className="text-[10px] text-slate-400 mt-2 text-right">
              +{data.languageBreakdown.length - 4} other language(s)
            </div>
          )}
        </div>

        {/* CARD 3: Top Completed Students Leaderboard */}
        <div className="bg-slate-950/60 border border-indigo-900/50 rounded-xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span className="font-semibold uppercase tracking-wider flex items-center gap-1 text-slate-300">
                <span>🏆</span> Top Completed Students
              </span>
              {data.topCompletedStudents.length > 5 && (
                <button
                  type="button"
                  onClick={() => setShowAllTop(!showAllTop)}
                  className="text-[11px] text-indigo-400 hover:text-indigo-300 font-bold underline cursor-pointer"
                >
                  {showAllTop ? "Show Top 5" : `Show All (${data.topCompletedStudents.length})`}
                </button>
              )}
            </div>

            {topList.length > 0 ? (
              <div className="mt-2 space-y-1.5 max-h-[170px] overflow-y-auto pr-1">
                {topList.map((st, idx) => (
                  <div
                    key={st.registerNumber}
                    className="flex items-center justify-between bg-slate-900/70 border border-slate-800/80 px-2.5 py-1.5 rounded-lg text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${
                        idx === 0 ? "bg-amber-400 text-amber-950" : idx === 1 ? "bg-slate-300 text-slate-950" : idx === 2 ? "bg-amber-600 text-white" : "bg-slate-800 text-slate-300"
                      }`}>
                        {idx + 1}
                      </span>
                      <div className="min-w-0 truncate">
                        <div className="font-bold text-white truncate text-[11px]">{st.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{st.registerNumber}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 text-right">
                      {st.primaryLanguage && st.primaryLanguage !== "N/A" && (
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${getLanguageColor(st.primaryLanguage)}`}>
                          {st.primaryLanguage}
                        </span>
                      )}
                      <span className="text-[11px] font-black text-emerald-400 font-mono bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800/50">
                        {st.completedQuestions} solved
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic py-4 text-center">
                No students have completed questions yet.
              </p>
            )}
          </div>

          <div className="text-[10px] text-slate-400 mt-2 pt-2 border-t border-slate-800/60 flex justify-between">
            <span>Ranked by questions completed</span>
            <span>{data.topCompletedStudents.length} active achiever(s)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
