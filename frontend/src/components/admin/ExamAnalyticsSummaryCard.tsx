import { useEffect, useState } from "react";
import { api } from "../../api/client";
import type { ExamLiveAnalyticsResponse } from "../../types";

interface Props {
  examId: number;
  isClass?: boolean;
}

export default function ExamAnalyticsSummaryCard({ examId, isClass }: Props) {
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

  function exportToPdf() {
    if (!data) return;

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Popup blocked! Please allow popups for this site to generate and print the PDF report.");
      return;
    }

    const languageRows = data.languageBreakdown.map((l) => `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 8px 12px; font-weight: bold; color: #0f172a; border-right: 1px solid #e2e8f0;">${l.language}</td>
        <td style="padding: 8px 12px; text-align: center; font-family: monospace; font-weight: bold; border-right: 1px solid #e2e8f0;">${l.count}</td>
        <td style="padding: 8px 12px; text-align: center; font-weight: 700; color: #4338ca; border-right: 1px solid #e2e8f0;">${l.percentage}%</td>
        <td style="padding: 8px 12px; width: 40%;">
          <div style="background: #e2e8f0; height: 10px; border-radius: 5px; overflow: hidden; width: 100%;">
            <div style="background: #4f46e5; height: 100%; width: ${l.percentage}%;"></div>
          </div>
        </td>
      </tr>
    `).join("");

    const studentRows = data.topCompletedStudents.map((st, idx) => `
      <tr style="border-bottom: 1px solid #e2e8f0; ${idx % 2 === 1 ? 'background-color: #f8fafc;' : ''}">
        <td style="padding: 8px 10px; text-align: center; font-weight: bold; color: #475569; border-right: 1px solid #e2e8f0;">#${idx + 1}</td>
        <td style="padding: 8px 12px; font-family: monospace; font-weight: bold; color: #0f172a; border-right: 1px solid #e2e8f0;">${st.registerNumber}</td>
        <td style="padding: 8px 12px; font-weight: 600; color: #1e293b; border-right: 1px solid #e2e8f0;">${st.name}</td>
        <td style="padding: 8px 12px; color: #334155; border-right: 1px solid #e2e8f0;">${st.department || "—"}</td>
        <td style="padding: 8px 12px; text-align: center; font-weight: 800; color: #15803d; border-right: 1px solid #e2e8f0;">${st.completedQuestions} / ${st.totalQuestions}</td>
        <td style="padding: 8px 12px; text-align: center; font-weight: 700; color: #4338ca; border-right: 1px solid #e2e8f0;">${st.score != null ? st.score : "—"}</td>
        <td style="padding: 8px 12px; text-align: center; font-weight: bold; color: #0f172a;">${st.primaryLanguage || "N/A"}</td>
      </tr>
    `).join("");

    const fullHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${data.examName} - ${isClass ? "Live Observation" : "Live Exam"} Participation & Analytics Report</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 12mm 14mm;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 12px;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .header {
      border-bottom: 2px solid #0f172a;
      padding-bottom: 12px;
      margin-bottom: 18px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .title {
      font-size: 19px;
      font-weight: 900;
      color: #0f172a;
      text-transform: uppercase;
      letter-spacing: -0.5px;
    }
    .subtitle {
      font-size: 13px;
      font-weight: 600;
      color: #4338ca;
      margin-top: 3px;
    }
    .meta {
      font-size: 11px;
      color: #64748b;
      margin-top: 4px;
    }
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin-bottom: 20px;
    }
    .card {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 10px 14px;
    }
    .card-label {
      font-size: 10px;
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .card-value {
      font-size: 18px;
      font-weight: 900;
      color: #0f172a;
      margin-top: 2px;
      font-family: monospace;
    }
    .card-sub {
      font-size: 10px;
      color: #475569;
      margin-top: 2px;
    }
    .section-title {
      font-size: 13px;
      font-weight: 800;
      color: #0f172a;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-top: 18px;
      margin-bottom: 8px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 4px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11px;
      border: 1px solid #cbd5e1;
      margin-bottom: 16px;
    }
    thead {
      display: table-header-group;
    }
    tr {
      page-break-inside: avoid;
    }
    th {
      background-color: #0f172a !important;
      color: #ffffff !important;
      font-weight: 800;
      text-transform: uppercase;
      font-size: 10px;
      letter-spacing: 0.5px;
      padding: 8px 10px;
      border-right: 1px solid #334155;
      text-align: left;
    }
    th:last-child {
      border-right: none;
    }
    .footer {
      margin-top: 24px;
      padding-top: 8px;
      border-top: 1px solid #cbd5e1;
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="title">Live Exam Participation & Analytics Report</div>
      <div class="subtitle">Exam / Observation: ${data.examName} (ID: ${data.examId})</div>
      <div class="meta">Generated: ${new Date().toLocaleString()} &bull; AI Proctoring & Examination System</div>
    </div>
    <div style="text-align: right;">
      <span style="display: inline-block; background: #e0e7ff; color: #3730a3; padding: 4px 10px; border-radius: 6px; font-weight: 800; font-size: 11px; border: 1px solid #c7d2fe;">
        STATUS: LIVE ACTIVE
      </span>
    </div>
  </div>

  <!-- Attendance & Participation Summary KPI Cards -->
  <div class="summary-grid">
    <div class="card" style="border-left: 4px solid #4f46e5;">
      <div class="card-label">Total Attended</div>
      <div class="card-value">${data.totalAttended} <span style="font-size: 12px; font-weight: normal; color: #64748b;">/ ${data.totalAssigned}</span></div>
      <div class="card-sub" style="font-weight: bold; color: #15803d;">${data.attendanceRate}% Participation Rate</div>
    </div>
    <div class="card" style="border-left: 4px solid #16a34a;">
      <div class="card-label">Completed</div>
      <div class="card-value" style="color: #16a34a;">${data.totalCompleted}</div>
      <div class="card-sub">Finished all questions</div>
    </div>
    <div class="card" style="border-left: 4px solid #2563eb;">
      <div class="card-label">In-Progress</div>
      <div class="card-value" style="color: #2563eb;">${data.totalInProgress}</div>
      <div class="card-sub">Actively writing now</div>
    </div>
    <div class="card" style="border-left: 4px solid #d97706;">
      <div class="card-label">Most Used Language</div>
      <div class="card-value" style="font-size: 15px; color: #b45309;">${data.mostlyUsedLanguage}</div>
      <div class="card-sub">${data.totalCodeSubmissions} code submissions</div>
    </div>
  </div>

  <!-- Programming Languages Section -->
  <div class="section-title">
    <span>Programming Language Distribution</span>
    <span style="font-size: 10px; color: #64748b; font-weight: 600;">Total Code Submissions: ${data.totalCodeSubmissions}</span>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width: 150px;">Language</th>
        <th style="text-align: center; width: 120px;">Submissions</th>
        <th style="text-align: center; width: 120px;">Percentage Share</th>
        <th>Visual Ratio</th>
      </tr>
    </thead>
    <tbody>
      ${languageRows || '<tr><td colspan="4" style="text-align: center; padding: 12px; color: #64748b;">No coding submissions recorded yet.</td></tr>'}
    </tbody>
  </table>

  <!-- Top Completed Students Leaderboard -->
  <div class="section-title">
    <span>Top Completed Students Leaderboard</span>
    <span style="font-size: 10px; color: #64748b; font-weight: 600;">Ranked by Questions Completed & Score</span>
  </div>
  <table>
    <thead>
      <tr>
        <th style="text-align: center; width: 45px;">Rank</th>
        <th style="width: 140px;">Register Number</th>
        <th>Student Name</th>
        <th>Department</th>
        <th style="text-align: center; width: 90px;">Completed</th>
        <th style="text-align: center; width: 80px;">Score</th>
        <th style="text-align: center; width: 100px;">Primary Lang</th>
      </tr>
    </thead>
    <tbody>
      ${studentRows || '<tr><td colspan="7" style="text-align: center; padding: 12px; color: #64748b;">No students have completed questions yet.</td></tr>'}
    </tbody>
  </table>

  <div class="footer">
    <div>AI Exam & Proctoring Portal &bull; Confidential Executive Report</div>
    <div>Page 1 of 1</div>
  </div>

  <script>
    window.addEventListener('load', () => {
      setTimeout(() => {
        window.focus();
        window.print();
      }, 300);
    });
  </script>
</body>
</html>`;

    printWindow.document.open();
    printWindow.document.write(fullHtml);
    printWindow.document.close();
  }

  const cardTitle = isClass ? "Live Observation Participation & Analytics" : "Live Exam Participation & Analytics";

  if (loading && !data) {
    return (
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border border-indigo-800/60 rounded-2xl p-6 text-white shadow-lg animate-pulse">
        <div className="flex items-center justify-between border-b border-indigo-900/80 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span>📈</span>
            <span className="text-sm font-black uppercase tracking-wider text-indigo-300">
              {cardTitle}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs text-indigo-200 font-medium">Calculating live metrics…</span>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-slate-950/60 border border-indigo-900/40 rounded-xl p-4 h-28 flex flex-col justify-center items-center">
            <span className="text-xs text-slate-400">Loading attendance metrics…</span>
          </div>
          <div className="bg-slate-950/60 border border-indigo-900/40 rounded-xl p-4 h-28 flex flex-col justify-center items-center">
            <span className="text-xs text-slate-400">Loading language breakdown…</span>
          </div>
          <div className="bg-slate-950/60 border border-indigo-900/40 rounded-xl p-4 h-28 flex flex-col justify-center items-center">
            <span className="text-xs text-slate-400">Loading student rankings…</span>
          </div>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border border-rose-800/60 rounded-2xl p-5 text-white shadow-lg space-y-3">
        <div className="flex items-center justify-between border-b border-indigo-900/80 pb-3">
          <span className="text-sm font-black uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
            <span>⚠️</span> {cardTitle}
          </span>
          <button
            onClick={fetchAnalytics}
            className="text-xs bg-indigo-700 hover:bg-indigo-600 active:bg-indigo-800 text-white font-bold px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
          >
            Retry Analytics
          </button>
        </div>
        <p className="text-xs text-rose-200">
          Unable to compute live analytics: {error}
        </p>
      </div>
    );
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
            <span>📈</span> {cardTitle}
          </span>
          <span className="text-[11px] text-slate-400 font-mono">
            &bull; Updated {lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
          </span>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <button
            onClick={exportToPdf}
            className="text-xs bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm"
            title="Download or Print Executive Analytics Report as PDF"
          >
            <span>📄</span>
            <span>Download PDF Report</span>
          </button>
          <button
            onClick={fetchAnalytics}
            disabled={loading}
            className="text-xs bg-indigo-900/60 hover:bg-indigo-800 active:bg-indigo-950 border border-indigo-700/60 text-indigo-200 font-bold px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            title="Refresh analytics data"
          >
            <span className={loading ? "animate-spin" : ""}>🔄</span>
            <span>{loading ? "Refreshing…" : "Refresh"}</span>
          </button>
        </div>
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
