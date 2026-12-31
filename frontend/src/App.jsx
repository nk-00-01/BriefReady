import React, { useState, useMemo } from "react";
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Copy,
  Check,
  Plus,
  Trash2,
  RotateCcw,
  Download,
  ArrowRight,
  ShieldCheck,
  Quote,
  Zap,
  ChevronLeft,
} from "lucide-react";

const API_URL = "https://briefready-tdid.onrender.com/api/analyze";

// Custom BriefReady Brand Logo (Rounded gradient mark + brief lines + verified check)
function BriefReadyLogo({ size = 36 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 drop-shadow-[0_4px_12px_rgba(59,130,246,0.35)]"
    >
      <defs>
        <linearGradient
          id="brGrad"
          x1="0"
          y1="0"
          x2="40"
          y2="40"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="55%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#brGrad)" />
      {/* Brief document lines */}
      <rect
        x="10"
        y="11"
        width="13"
        height="2.6"
        rx="1.3"
        fill="white"
        fillOpacity="0.95"
      />
      <rect
        x="10"
        y="17"
        width="18"
        height="2.6"
        rx="1.3"
        fill="white"
        fillOpacity="0.7"
      />
      <rect
        x="10"
        y="23"
        width="10"
        height="2.6"
        rx="1.3"
        fill="white"
        fillOpacity="0.55"
      />
      {/* Verified badge circle + check */}
      <circle cx="27.5" cy="26.5" r="7" fill="#0B1120" />
      <circle
        cx="27.5"
        cy="26.5"
        r="5.5"
        fill="#10B981"
      />
      <path
        d="M25.2 26.5L26.8 28.1L30 24.9"
        stroke="white"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const PRESET_SAMPLES = [
  {
    label: "Bakery Website",
    tag: "Web",
    text: "Hi team, we need a modern, simple bakery website quickly. Users should be able to view the menu and place orders on WhatsApp. Make it look professional and clean.",
  },
  {
  label: "Telugu / Tenglish",
  tag: "Multi-Lang",
  text: "Bro, ma bakery kosam oka modern website kavali. Menu chusi WhatsApp lo order pettukovali. Konchem ASAP chesi ivvu, simple ga undali.",
},
  {
    label: "2D Mobile Game",
    tag: "Game",
    text: "Can you build a cool 2D endless runner mobile game with nice graphics and a leaderboard? We want to launch it soon and keep it budget-friendly.",
  },
  {
    label: "SaaS Software",
    tag: "Software",
    text: "We need an internal inventory management web app where staff can track stock and managers get alerts. Keep the UI clean and make it user-friendly.",
  },
  {
    label: "Super Vague",
    tag: "Edge Case",
    text: "Need a good app ASAP. Make it look modern.",
  },
];

function highlightVagueWords(text, vagueWords = []) {
  if (!vagueWords.length) return text;
  const escaped = vagueWords.map((w) =>
    w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  );
  const regex = new RegExp(`\\b(${escaped.join("|")})\\b`, "gi");
  const parts = text.split(regex);
  return parts.map((part, idx) =>
    vagueWords.some((w) => w.toLowerCase() === part.toLowerCase()) ? (
      <mark
        key={idx}
        className="bg-amber-400/25 text-amber-200 border border-amber-400/40 px-1.5 py-0.5 rounded-md font-medium"
        title="Flagged vague term"
      >
        {part}
      </mark>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

const STATUS_STYLES = {
  Confirmed: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
  Unclear: "bg-amber-500/15 text-amber-300 border-amber-400/30",
  Missing: "bg-rose-500/15 text-rose-300 border-rose-400/30",
};

const STATUS_BORDERS = {
  Confirmed: "border-l-emerald-400",
  Unclear: "border-l-amber-400",
  Missing: "border-l-rose-400",
};

const STATUS_ICONS = {
  Confirmed: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />,
  Unclear: <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />,
  Missing: <HelpCircle className="w-4 h-4 text-rose-400 shrink-0" />,
};

export default function App() {
  const [view, setView] = useState("landing");
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const [checklist, setChecklist] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [newTask, setNewTask] = useState("");
  const [newQuestion, setNewQuestion] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [copiedQuestions, setCopiedQuestions] = useState(false);

  const readiness = useMemo(() => {
    if (!checklist.length) return { percent: 0, confirmed: 0, total: 0 };
    const confirmed = checklist.filter((c) => c.status === "Confirmed").length;
    return {
      percent: Math.round((confirmed / checklist.length) * 100),
      confirmed,
      total: checklist.length,
    };
  }, [checklist]);

  const counts = useMemo(() => {
    if (!result) return { All: 0, Confirmed: 0, Unclear: 0, Missing: 0 };
    return result.requirements.reduce(
      (acc, r) => {
        acc.All += 1;
        acc[r.status] = (acc[r.status] || 0) + 1;
        return acc;
      },
      { All: 0, Confirmed: 0, Unclear: 0, Missing: 0 }
    );
  }, [result]);

  const filteredRequirements = useMemo(() => {
    if (!result) return [];
    if (activeFilter === "All") return result.requirements;
    return result.requirements.filter((r) => r.status === activeFilter);
  }, [result, activeFilter]);

  const buildBriefMarkdown = () => {
    if (!result) return "";
    const confirmedList = result.requirements
      .filter((r) => r.status === "Confirmed")
      .map((r) => `- **${r.category}:** ${r.detail} (Quote: "${r.quote}")`)
      .join("\n");

    const checklistText = checklist
      .map((item) => `- [ ] ${item.task} *(${item.status})*`)
      .join("\n");

    const questionsText = questions.map((q, i) => `${i + 1}. ${q}`).join("\n");

    return `# Project Brief (${result.project_type})

**Brief Readiness:** ${readiness.percent}% (${readiness.confirmed}/${readiness.total} deliverables confirmed)

## Original Request
> ${result.original_request}

## Confirmed Requirements
${confirmedList || "- None explicitly confirmed"}

## Deliverables Checklist
${checklistText || "- No deliverables listed"}

## Questions to Confirm with Client
${questionsText || "- None"}
`;
  };

  const handleAnalyze = async () => {
    if (!inputText.trim()) {
      setError("Please paste a client project request first.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: inputText }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to analyze request.");
      }
      const data = await res.json();
      setResult(data);
      setChecklist(data.checklist || []);
      setQuestions(data.client_questions || []);
      setActiveFilter("All");
    } catch (err) {
      setError(
        err.message ||
          "Could not reach the backend API. Make sure the FastAPI server is running."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopyBrief = () => {
    navigator.clipboard.writeText(buildBriefMarkdown());
    setCopiedBrief(true);
    setTimeout(() => setCopiedBrief(false), 2000);
  };

  const handleExportPDF = () => {
  window.print();
};

  const handleCopyQuestions = () => {
    const text =
      "Hi! Thanks for sharing the project details. To make sure we build exactly what you need, could you confirm a few quick points?\n\n" +
      questions.map((q, i) => `${i + 1}. ${q}`).join("\n");
    navigator.clipboard.writeText(text);
    setCopiedQuestions(true);
    setTimeout(() => setCopiedQuestions(false), 2000);
  };

  const updateChecklistItem = (index, field, value) => {
    const updated = [...checklist];
    updated[index] = { ...updated[index], [field]: value };
    setChecklist(updated);
  };

  const addChecklistItem = () => {
    if (!newTask.trim()) return;
    setChecklist([...checklist, { task: newTask.trim(), status: "Confirmed" }]);
    setNewTask("");
  };

  const removeChecklistItem = (index) => {
    setChecklist(checklist.filter((_, i) => i !== index));
  };

  const updateQuestion = (index, value) => {
    const updated = [...questions];
    updated[index] = value;
    setQuestions(updated);
  };

  const addQuestion = () => {
    if (!newQuestion.trim()) return;
    setQuestions([...questions, newQuestion.trim()]);
    setNewQuestion("");
  };

  const removeQuestion = (index) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  // Ambient Background shared across all views
  const BackgroundOrbs = () => (
    <>
      <div className="pointer-events-none fixed -top-32 -left-32 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl" />
      <div className="pointer-events-none fixed top-40 -right-32 w-[28rem] h-[28rem] bg-indigo-600/20 rounded-full blur-3xl" />
      <div className="pointer-events-none fixed bottom-0 left-1/3 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl" />
    </>
  );

  // ==========================================
  // VIEW 1: LANDING PAGE
  // ==========================================
  if (view === "landing") {
    return (
      <div className="min-h-screen bg-[#0B1120] text-white relative overflow-hidden">
        <BackgroundOrbs />

        {/* Navbar */}
        <nav className="relative z-10 max-w-6xl mx-auto px-6 py-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BriefReadyLogo size={38} />
            <span className="text-xl font-bold tracking-tight">BriefReady</span>
          </div>
          <button
            onClick={() => setView("workspace")}
            className="text-sm font-medium text-slate-300 hover:text-white transition cursor-pointer"
          >
            Open App →
          </button>
        </nav>

        {/* Hero */}
        <section className="relative z-10 max-w-6xl mx-auto px-6 pt-12 pb-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 backdrop-blur-md px-3.5 py-1.5 rounded-full text-xs font-medium text-blue-200">
              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
              Fact-first Project Brief Reviewer
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
              Turn vague client chats into{" "}
              <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-indigo-400 bg-clip-text text-transparent">
                verified briefs
              </span>
            </h1>

            <p className="text-slate-300 text-lg leading-relaxed max-w-xl">
              Paste any informal WhatsApp, Slack, or email request. BriefReady
              separates <strong className="text-emerald-300">Confirmed</strong>{" "}
              facts from <strong className="text-amber-300">Unclear</strong>{" "}
              wording and <strong className="text-rose-300">Missing</strong>{" "}
              decisions—without inventing assumptions.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={() => setView("workspace")}
                className="group inline-flex items-center gap-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-base px-8 py-4 rounded-2xl shadow-xl shadow-blue-600/30 transition-all hover:scale-[1.02] cursor-pointer"
              >
                Let&apos;s Start
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              <span className="text-xs text-slate-400">
                No login required • Zero integrations needed
              </span>
            </div>
          </div>

          {/* Live Preview Mockup */}
          <div className="lg:col-span-5">
            <div className="bg-white/5 backdrop-blur-xl border border-white/15 rounded-3xl p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="uppercase tracking-wider font-semibold">
                  Sample Review
                </span>
                <span className="bg-blue-500/20 text-blue-300 border border-blue-400/20 px-2.5 py-0.5 rounded-full font-medium">
                  Website
                </span>
              </div>

              <div className="bg-slate-900/80 border border-white/10 rounded-xl p-3.5 text-sm text-slate-300 leading-relaxed">
                &ldquo;Need a{" "}
                <span className="bg-amber-400/20 text-amber-200 px-1 rounded">
                  modern
                </span>{" "}
                bakery website{" "}
                <span className="bg-amber-400/20 text-amber-200 px-1 rounded">
                  ASAP
                </span>{" "}
                with WhatsApp orders.&rdquo;
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between bg-emerald-500/10 border border-emerald-400/20 rounded-xl px-3.5 py-2.5 text-xs">
                  <span className="text-emerald-200 font-medium">
                    WhatsApp ordering feature
                  </span>
                  <span className="text-emerald-300 font-semibold">
                    Confirmed
                  </span>
                </div>
                <div className="flex items-center justify-between bg-amber-500/10 border border-amber-400/20 rounded-xl px-3.5 py-2.5 text-xs">
                  <span className="text-amber-200 font-medium">
                    &ldquo;modern&rdquo; &amp; &ldquo;ASAP&rdquo; wording
                  </span>
                  <span className="text-amber-300 font-semibold">Unclear</span>
                </div>
                <div className="flex items-center justify-between bg-rose-500/10 border border-rose-400/20 rounded-xl px-3.5 py-2.5 text-xs">
                  <span className="text-rose-200 font-medium">
                    Page count, budget &amp; deadline
                  </span>
                  <span className="text-rose-300 font-semibold">Missing</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Highlights */}
        <section className="relative z-10 max-w-6xl mx-auto px-6 pb-16 grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              icon: <ShieldCheck className="w-5 h-5 text-emerald-400" />,
              title: "Zero Hallucinations",
              desc: "Never silently invents deadlines, budgets, or pages. Unstated items stay clearly marked To be confirmed.",
            },
            {
              icon: <Quote className="w-5 h-5 text-blue-400" />,
              title: "Exact Quote Citations",
              desc: "Every confirmed and unclear item cites the exact phrase from the client's original request.",
            },
            {
              icon: <Zap className="w-5 h-5 text-amber-400" />,
              title: "Dynamic & Copy-Ready",
              desc: "Adapts checklists for websites, apps, games, or software—edit inline and copy or download in one click.",
            },
          ].map((f, i) => (
            <div
              key={i}
              className="bg-white/5 border border-white/10 rounded-2xl p-5 backdrop-blur-sm hover:bg-white/[0.08] transition"
            >
              <div className="bg-white/10 w-10 h-10 rounded-xl flex items-center justify-center mb-3">
                {f.icon}
              </div>
              <h3 className="font-semibold text-white mb-1">{f.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </section>
      </div>
    );
  }

  // ==========================================
  // VIEW 2: DARK GLASSMORPHIC WORKSPACE
  // ==========================================
  return (
    <div className="min-h-screen bg-[#0B1120] text-white relative overflow-x-hidden">
      <BackgroundOrbs />

      {/* Header */}
      <header className="relative z-20 bg-[#0B1120]/75 backdrop-blur-xl border-b border-white/10 sticky top-0">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between">
          <button
            onClick={() => {
              setView("landing");
              setResult(null);
              setError("");
            }}
            className="flex items-center gap-3 group cursor-pointer"
          >
            <BriefReadyLogo size={34} />
            <div className="text-left">
              <h1 className="text-lg font-bold tracking-tight text-white group-hover:text-blue-300 transition">
                BriefReady
              </h1>
              <p className="text-[11px] text-slate-400">
                Fact-first project brief reviewer
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2">
            {result ? (
              <button
                onClick={() => {
                  setResult(null);
                  setError("");
                }}
                className="flex items-center gap-1.5 text-sm font-medium text-slate-200 hover:text-white px-3.5 py-2 rounded-xl bg-white/5 border border-white/15 hover:bg-white/10 transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                New Review
              </button>
            ) : (
              <button
                onClick={() => setView("landing")}
                className="flex items-center gap-1 text-sm font-medium text-slate-400 hover:text-white px-3 py-1.5 rounded-lg transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Home
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-6 py-10">
        {/* INPUT VIEW */}
        {!result && (
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-8">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300 bg-blue-500/15 border border-blue-400/30 px-3 py-1 rounded-full mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                Step 1 of 2
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                Paste a client project request
              </h2>
              <p className="text-slate-400 text-sm mt-2.5 max-w-xl mx-auto leading-relaxed">
                Drop in any WhatsApp, Slack, or email message. We&apos;ll flag
                vague terms, extract confirmed facts with quotes, and spot
                what&apos;s missing.
              </p>
            </div>

            <div className="bg-white/5 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/15 p-7">
              {/* Preset Sample Pills */}
              <div className="mb-4">
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2.5">
                  Or try a sample request
                </p>
                <div className="flex flex-wrap gap-2">
                  {PRESET_SAMPLES.map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      onClick={() => {
                        setInputText(sample.text);
                        setError("");
                      }}
                      className="flex items-center gap-1.5 text-xs font-medium bg-white/5 hover:bg-blue-500/20 text-slate-200 hover:text-blue-200 border border-white/10 hover:border-blue-400/40 px-3 py-1.5 rounded-xl transition cursor-pointer"
                    >
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-white/10 text-slate-300 px-1.5 py-0.5 rounded">
                        {sample.tag}
                      </span>
                      {sample.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative">
                <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  rows={6}
                  placeholder="e.g., Hi team, we need a modern website quickly with a menu and WhatsApp ordering..."
                  className="w-full rounded-2xl border border-white/15 bg-slate-900/70 focus:bg-slate-900/90 p-4 text-slate-100 placeholder:text-slate-500 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500/60 focus:border-blue-400/60 resize-y transition"
                />
                <span className="absolute bottom-3 right-4 text-[11px] text-slate-500">
                  {inputText.length} chars
                </span>
              </div>

              {error && (
                <div className="mt-3 text-sm text-rose-300 bg-rose-500/15 border border-rose-400/30 rounded-xl px-4 py-2.5">
                  {error}
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-400">
                  Original wording stays visible • Editable output
                </span>

                <button
                  onClick={handleAnalyze}
                  disabled={loading}
                  className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-60 text-white font-semibold px-7 py-3 rounded-xl shadow-lg shadow-blue-600/30 transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  {loading ? "Reviewing Brief..." : "Generate Brief Review"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SPLIT-SCREEN RESULT VIEW */}
        {result && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT PANEL */}
            <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
              <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/15 shadow-2xl p-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-slate-300 text-xs uppercase tracking-wider">
                    Original Request
                  </h3>
                  <span className="text-xs font-semibold bg-blue-500/20 text-blue-300 border border-blue-400/30 px-2.5 py-0.5 rounded-full">
                    {result.project_type}
                  </span>
                </div>

                <blockquote className="text-slate-200 text-sm leading-relaxed bg-slate-900/75 border-l-4 border-blue-500 p-4 rounded-r-xl">
                  {highlightVagueWords(
                    result.original_request,
                    result.flagged_vague_words
                  )}
                </blockquote>

                {result.flagged_vague_words?.length > 0 && (
                  <div className="mt-4">
                    <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                      Flagged Vague Terms
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {result.flagged_vague_words.map((word, idx) => (
                        <span
                          key={idx}
                          className="text-xs font-medium bg-amber-400/20 text-amber-200 border border-amber-400/30 px-2 py-0.5 rounded-md"
                        >
                          &ldquo;{word}&rdquo;
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
<div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/15 shadow-xl p-5 space-y-2.5 print:hidden">
                <button
                  onClick={handleCopyBrief}
                  className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-sm font-semibold py-2.5 rounded-xl shadow-lg shadow-blue-600/25 transition cursor-pointer"
                >
                  {copiedBrief ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-300" />
                      Copied Final Brief!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy Final Brief (Markdown)
                    </>
                  )}
                </button>

                <button
  onClick={handleExportPDF}
  className="w-full flex items-center justify-center gap-2 bg-white/10 hover:bg-white/15 text-slate-100 border border-white/15 text-sm font-semibold py-2.5 rounded-xl transition cursor-pointer print:hidden"
>
  <Download className="w-4 h-4" />
  Export Brief (PDF)
</button>

                <button
                  onClick={handleCopyQuestions}
                  className="w-full flex items-center justify-center gap-2 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 border border-cyan-400/30 text-sm font-semibold py-2.5 rounded-xl transition cursor-pointer"
                >
                  {copiedQuestions ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-300" />
                      Copied Client Questions!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy Client Questions
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* RIGHT PANEL */}
            <div className="lg:col-span-8 space-y-6">
              {/* Live Readiness Score Bar */}
              <section className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/15 shadow-xl p-5">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      Brief Readiness Score
                    </h3>
                    <p className="text-xs text-slate-400">
                      {readiness.confirmed} of {readiness.total} deliverables
                      confirmed (updates live as you edit)
                    </p>
                  </div>
                  <span
                    className={`text-xl font-extrabold ${
                      readiness.percent >= 75
                        ? "text-emerald-400"
                        : readiness.percent >= 40
                        ? "text-amber-400"
                        : "text-rose-400"
                    }`}
                  >
                    {readiness.percent}%
                  </span>
                </div>
                <div className="w-full h-3 bg-slate-900/80 rounded-full overflow-hidden border border-white/10">
                  <div
                    className={`h-full transition-all duration-300 rounded-full ${
                      readiness.percent >= 75
                        ? "bg-gradient-to-r from-emerald-500 to-teal-400"
                        : readiness.percent >= 40
                        ? "bg-gradient-to-r from-amber-500 to-yellow-400"
                        : "bg-gradient-to-r from-rose-500 to-orange-400"
                    }`}
                    style={{ width: `${readiness.percent}%` }}
                  />
                </div>
              </section>

              {/* 1. Requirement Breakdown */}
              <section className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/15 shadow-xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <h3 className="text-lg font-bold text-white">
                    Requirement Breakdown
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {["All", "Confirmed", "Unclear", "Missing"].map((tab) => (
                      <button
                        key={tab}
                        onClick={() => setActiveFilter(tab)}
                        className={`text-xs font-semibold px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                          activeFilter === tab
                            ? "bg-blue-600 text-white border-blue-500"
                            : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10"
                        }`}
                      >
                        {tab} ({counts[tab] || 0})
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  {filteredRequirements.map((item, idx) => (
                    <div
                      key={idx}
                      className={`bg-slate-900/60 border border-white/10 border-l-4 ${
                        STATUS_BORDERS[item.status]
                      } rounded-xl p-4 flex flex-col gap-1.5 hover:bg-slate-900/80 transition`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-semibold text-sm text-white">
                          {STATUS_ICONS[item.status]}
                          <span>{item.category}</span>
                        </div>
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                            STATUS_STYLES[item.status]
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <p className="text-sm text-slate-300">{item.detail}</p>
                      {item.quote && (
                        <p className="text-xs text-slate-400 italic bg-white/5 px-3 py-1.5 rounded-lg border border-white/10">
                          Cited quote: &ldquo;{item.quote}&rdquo;
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              {/* 2. Editable Deliverables Checklist */}
              <section className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/15 shadow-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-white">
                    Editable Deliverables Checklist
                  </h3>
                  <span className="text-xs text-slate-400">
                    Toggle status to update readiness score
                  </span>
                </div>

                <div className="space-y-2.5">
                  {checklist.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 bg-slate-900/60 border border-white/10 rounded-xl px-3 py-2"
                    >
                      <input
                        type="text"
                        value={item.task}
                        onChange={(e) =>
                          updateChecklistItem(idx, "task", e.target.value)
                        }
                        className="flex-1 bg-transparent text-sm text-slate-100 focus:outline-none"
                      />
                      <select
                        value={item.status}
                        onChange={(e) =>
                          updateChecklistItem(idx, "status", e.target.value)
                        }
                        className={`text-xs font-semibold px-2 py-1 rounded-lg border focus:outline-none bg-slate-900 ${
                          item.status === "Confirmed"
                            ? "text-emerald-300 border-emerald-400/30"
                            : "text-amber-300 border-amber-400/30"
                        }`}
                      >
                        <option value="Confirmed">Confirmed</option>
                        <option value="To be confirmed">To be confirmed</option>
                      </select>
                      <button
                        onClick={() => removeChecklistItem(idx)}
                        className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer transition"
                        title="Delete item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={newTask}
                    onChange={(e) => setNewTask(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addChecklistItem()}
                    placeholder="Add a custom deliverable..."
                    className="flex-1 rounded-xl border border-white/15 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/60"
                  />
                  <button
                    onClick={addChecklistItem}
                    className="flex items-center gap-1 bg-white/10 hover:bg-white/20 border border-white/15 text-white text-sm font-medium px-4 py-2 rounded-xl cursor-pointer transition"
                  >
                    <Plus className="w-4 h-4" />
                    Add
                  </button>
                </div>
              </section>

              {/* 3. Prioritised Client Questions */}
              <section className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/15 shadow-xl p-6">
                <h3 className="text-lg font-bold text-white mb-4">
                  Prioritised Questions for the Client
                </h3>
                <div className="space-y-2.5">
                  {questions.map((q, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2.5 bg-blue-500/10 border border-blue-400/20 rounded-xl px-3 py-2"
                    >
                      <span className="text-xs font-bold text-blue-300 w-5 shrink-0">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        value={q}
                        onChange={(e) => updateQuestion(idx, e.target.value)}
                        className="flex-1 bg-transparent text-sm text-slate-100 focus:outline-none py-1"
                      />
                      <button
                        onClick={() => removeQuestion(idx)}
                        className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer transition"
                        title="Delete question"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={newQuestion}
                    onChange={(e) => setNewQuestion(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addQuestion()}
                    placeholder="Add another question for the client..."
                    className="flex-1 rounded-xl border border-white/15 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/60"
                  />
                  <button
                    onClick={addQuestion}
                    className="flex items-center gap-1 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium px-4 py-2 rounded-xl cursor-pointer transition"
                  >
                    <Plus className="w-4 h-4" />
                    Add
                  </button>
                </div>
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}