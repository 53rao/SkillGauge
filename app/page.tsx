"use client";

import React, { useState } from "react";
import roles from "@/data/roles.json";
import { useProgress } from "@/lib/useProgress";
import { getQuizQuestion, submitAnswer, generateRoadmap } from "@/lib/api";
import type { Target, QuizQuestion, QuizResult, Role } from "@/lib/types";
import { Gauge } from "@/components/ProgressBar";
import { WeekStrip, WeekItem } from "@/components/WeekStrip";
import { RoadmapItemRow, RoadmapRowItem } from "@/components/RoadmapItemRow";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatIsoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatShortDate(isoString: string): string {
  const clean = (isoString || "").slice(0, 10);
  const [y, m, day] = clean.split("-").map(Number);
  if (!isNaN(y) && !isNaN(m) && !isNaN(day)) {
    return new Date(y, m - 1, day).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  }
  return clean;
}

/** Derive flat RoadmapRowItems from a Target + its Role definition */
function deriveItems(target: Target, role: Role): RoadmapRowItem[] {
  return role.skills.map((s) => ({
    itemId: s.itemId,
    skillName: s.skillName,
    scheduledDate: target.scheduledDates[s.itemId] ?? target.addedAt,
    status: target.progress[s.itemId] ?? "open",
  }));
}

/** Resolve complete Role definition for either predefined or custom target */
function getRoleForTarget(target: Target): Role | undefined {
  if (target.customSkills && target.company && target.role) {
    return {
      roleId: target.roleId,
      company: target.company,
      role: target.role,
      skills: target.customSkills,
    };
  }
  const found = roles.find((r) => r.roleId === target.roleId);
  if (found) {
    return {
      ...found,
      company: target.company ?? found.company,
      role: target.role ?? found.role,
    };
  }
  return undefined;
}

/** Derive WeekItems across all targets for the WeekStrip */
function deriveAllWeekItems(targets: Target[]): WeekItem[] {
  const items: WeekItem[] = [];
  for (const t of targets) {
    const role = getRoleForTarget(t);
    if (!role) continue;
    for (const s of role.skills) {
      items.push({
        itemId: s.itemId,
        scheduledDate: t.scheduledDates[s.itemId] ?? t.addedAt,
        status: t.progress[s.itemId] ?? "open",
      });
    }
  }
  return items;
}

// ─── TargetSection ────────────────────────────────────────────────────────────

function TargetSection({
  target,
  role,
  activeDayFilter,
  onOpenQuiz,
}: {
  target: Target;
  role: Role;
  activeDayFilter: string | null;
  onOpenQuiz: (item: RoadmapRowItem, roleId: string) => void;
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const todayIso = formatIsoDate(new Date());

  const allItems = deriveItems(target, role);
  const totalItems = allItems.length;
  const verifiedItems = allItems.filter((i) => i.status === "verified").length;
  const percentage = totalItems > 0 ? Math.round((verifiedItems / totalItems) * 100) : 0;

  const filteredItems = activeDayFilter
    ? allItems.filter((item) => {
        const itemDate = (item.scheduledDate || "").slice(0, 10);
        if (itemDate === activeDayFilter) return true;
        // Today column also shows overdue open items
        if (
          activeDayFilter === todayIso &&
          itemDate &&
          itemDate < todayIso &&
          item.status === "open"
        ) {
          return true;
        }
        return false;
      })
    : allItems;

  return (
    <div className="mb-8 rounded-xl border border-border bg-surface/30 transition-all overflow-hidden shadow-sm">
      {/* Collapsible header */}
      <div
        onClick={() => setIsCollapsed((c) => !c)}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-surface/80 hover:bg-surface border-b border-border/60 cursor-pointer select-none transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button
            type="button"
            className="text-text-muted hover:text-text-primary p-1 rounded transition-colors flex-shrink-0"
            aria-label={isCollapsed ? "Expand section" : "Collapse section"}
          >
            <svg
              className={`w-4 h-4 transform transition-transform duration-200 ${
                isCollapsed ? "-rotate-90" : "rotate-0"
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          <div className="flex flex-wrap items-baseline gap-2 min-w-0">
            <h2 className="font-space text-lg sm:text-xl font-bold tracking-tight text-text-primary truncate">
              {role.company}{" "}
              <span className="text-text-muted font-normal text-base">— {role.role}</span>
            </h2>
            {target.targetDeadline && (
              <span className="inline-flex items-center gap-1 font-mono text-xs text-text-muted bg-graphite/80 px-2 py-0.5 rounded border border-border">
                <svg className="w-3 h-3 text-pending" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                Deadline: {formatShortDate(target.targetDeadline)}
              </span>
            )}
          </div>
        </div>

        {/* Gauge + stats */}
        <div className="flex items-center gap-4 sm:self-center self-end flex-shrink-0">
          <div className="text-right">
            <div className="font-mono text-xs font-medium text-text-muted">
              <span className="text-text-primary font-semibold">{verifiedItems}</span> / {totalItems} verified
            </div>
            <div className="font-mono text-[11px] text-verified">{percentage}% readiness</div>
          </div>
          <Gauge verified={verifiedItems} total={totalItems} size="sm" />
        </div>
      </div>

      {/* Items list */}
      {!isCollapsed && (
        <div className="p-3 sm:p-4 space-y-2">
          {filteredItems.length === 0 ? (
            <div className="p-6 text-center text-sm text-text-muted font-inter">
              {allItems.length === 0
                ? "No skills found for this role."
                : "No skills scheduled for the selected study calendar date in this target."}
            </div>
          ) : (
            filteredItems.map((item) => (
              <RoadmapItemRow
                key={item.itemId}
                item={item}
                roleId={target.roleId}
                company={role.company}
                role={role.role}
                onOpenQuiz={onOpenQuiz}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}

// ─── QuizSlideOver ────────────────────────────────────────────────────────────

function QuizSlideOver({
  item,
  roleId,
  company,
  role,
  onClose,
  onPass,
}: {
  item: RoadmapRowItem | null;
  roleId: string | null;
  company: string;
  role: string;
  onClose: () => void;
  onPass: (roleId: string, itemId: string) => void;
}) {
  const [answer, setAnswer] = useState("");
  const [isLoadingQuestion, setIsLoadingQuestion] = useState(false);
  const [quizQuestion, setQuizQuestion] = useState<QuizQuestion | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<QuizResult | null>(null);

  // Load quiz question when item changes
  React.useEffect(() => {
    if (!item) {
      setAnswer("");
      setResult(null);
      setQuizQuestion(null);
      return;
    }
    let cancelled = false;
    setIsLoadingQuestion(true);
    setAnswer("");
    setResult(null);
    getQuizQuestion(item.skillName).then((q) => {
      if (!cancelled) {
        setQuizQuestion(q);
        setIsLoadingQuestion(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [item?.itemId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!item || !roleId) return null;

  const currentStatus = item.status;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answer.trim() || isSubmitting || !quizQuestion) return;
    setIsSubmitting(true);
    try {
      const res = await submitAnswer(item.skillName, quizQuestion.question, answer);
      setResult(res);
      if (res.pass) {
        onPass(roleId, item.itemId);
      }
    } catch {
      setResult({
        pass: false,
        feedback: "An error occurred submitting your answer. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true" aria-labelledby="quiz-title">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-xl bg-surface border-l border-border shadow-2xl flex flex-col overflow-y-auto">
          {/* Header */}
          <div className="p-6 border-b border-border bg-graphite/40">
            <div className="flex items-start justify-between">
              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono bg-border text-text-muted mb-2">
                  {company} — {role}
                </span>
                <h3 id="quiz-title" className="font-space text-xl font-bold text-text-primary leading-tight">
                  {item.skillName}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="text-text-muted hover:text-text-primary p-2 rounded-lg bg-surface/60 hover:bg-surface border border-border transition-colors cursor-pointer"
                aria-label="Close quiz panel"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <span className="text-xs font-inter text-text-muted">Status:</span>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-medium ${
                  currentStatus === "verified" || result?.pass
                    ? "bg-verified/15 text-verified border border-verified/30"
                    : "bg-pending/15 text-pending border border-pending/30"
                }`}
              >
                {currentStatus === "verified" || result?.pass ? "Verified Skill" : "Verification Required"}
              </span>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 p-6 space-y-6">
            {isLoadingQuestion ? (
              <div className="space-y-4 py-8">
                <div className="flex items-center gap-3 text-text-muted text-sm font-inter animate-pulse">
                  <svg className="animate-spin h-5 w-5 text-verified" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span>Loading verification challenge for {item.skillName}…</span>
                </div>
                <div className="h-28 bg-graphite/60 rounded-xl border border-border/80 animate-pulse" />
                <div className="h-36 bg-graphite/40 rounded-xl border border-border/50 animate-pulse" />
              </div>
            ) : (
              <div className="space-y-6">
                {/* Question */}
                <div>
                  <h4 className="font-space text-xs font-semibold tracking-wider uppercase text-text-muted mb-2">
                    Verification Challenge
                  </h4>
                  <div className="bg-graphite border border-border rounded-xl p-4 sm:p-5 text-sm sm:text-base text-text-primary font-inter leading-relaxed shadow-inner">
                    {quizQuestion?.question}
                  </div>
                </div>

                {!result ? (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label
                        htmlFor="quiz-answer"
                        className="block font-space text-xs font-semibold tracking-wider uppercase text-text-muted mb-2"
                      >
                        Your Explanation &amp; Rationale
                      </label>
                      <textarea
                        id="quiz-answer"
                        value={answer}
                        onChange={(e) => setAnswer(e.target.value)}
                        placeholder="Explain concepts, trade-offs, examples, and real-world considerations…"
                        rows={6}
                        disabled={isSubmitting || currentStatus === "verified"}
                        className="w-full rounded-xl bg-graphite border border-border p-4 text-sm sm:text-base text-text-primary placeholder:text-text-muted focus:outline-none focus:border-verified transition-colors resize-y font-inter"
                      />
                      <p className="mt-1.5 text-xs text-text-muted">
                        Self-checking is not permitted. The AI evaluator grades your response.
                      </p>
                    </div>

                    {currentStatus !== "verified" && (
                      <button
                        type="submit"
                        disabled={isSubmitting || !answer.trim()}
                        className="w-full flex items-center justify-center gap-2 rounded-xl bg-verified px-5 py-3 font-space text-sm font-semibold text-graphite shadow-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
                      >
                        {isSubmitting ? (
                          <>
                            <svg className="animate-spin h-4 w-4 text-graphite" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            <span>AI Evaluating Response…</span>
                          </>
                        ) : (
                          <>
                            <span>Submit Verification Quiz</span>
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                            </svg>
                          </>
                        )}
                      </button>
                    )}
                  </form>
                ) : (
                  <div className="space-y-4">
                    <div
                      className={`p-5 rounded-xl border ${
                        result.pass
                          ? "bg-verified/10 border-verified/40 text-verified"
                          : "bg-pending/10 border-pending/40 text-pending"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 mt-0.5">
                          {result.pass ? (
                            <svg className="h-6 w-6 text-verified" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          ) : (
                            <svg className="h-6 w-6 text-pending" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                          )}
                        </div>
                        <div className="space-y-1">
                          <h4 className="font-space font-bold text-base">
                            {result.pass ? "Verification Successful!" : "Verification Needs Work"}
                          </h4>
                          <p className="font-inter text-sm leading-relaxed text-text-primary">
                            {result.feedback}
                          </p>
                        </div>
                      </div>
                    </div>

                    {result.pass ? (
                      <button
                        type="button"
                        onClick={onClose}
                        className="w-full flex items-center justify-center gap-2 rounded-xl bg-verified px-5 py-3 font-space text-sm font-semibold text-graphite shadow-lg hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <span>Mark Complete &amp; Return to Roadmap</span>
                      </button>
                    ) : (
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => setResult(null)}
                          className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-pending px-5 py-3 font-space text-sm font-semibold text-graphite shadow-lg hover:opacity-90 transition-opacity cursor-pointer"
                        >
                          <span>Refine Answer &amp; Retry</span>
                        </button>
                        <button
                          type="button"
                          onClick={onClose}
                          className="px-4 py-3 rounded-xl border border-border text-sm font-space font-medium text-text-muted hover:text-text-primary hover:bg-surface transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="p-4 border-t border-border bg-graphite/30 text-center text-xs text-text-muted font-inter">
            Skill Gauge AI Evaluator • Self-checking disabled to ensure role readiness
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function SkillGaugePage() {
  const { targets, addTarget, markVerified } = useProgress();

  // Top bar mode state ("predefined" | "custom")
  const [targetMode, setTargetMode] = useState<"predefined" | "custom">("predefined");

  // Top bar form state (Mode A)
  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [roleSearch, setRoleSearch] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [deadlineInput, setDeadlineInput] = useState("");

  // Mode B (Custom) state
  const [customCompany, setCustomCompany] = useState("");
  const [customRole, setCustomRole] = useState("");
  const [customJobLink, setCustomJobLink] = useState("");
  const [isGeneratingRoadmap, setIsGeneratingRoadmap] = useState(false);
  const [customError, setCustomError] = useState<string | null>(null);
  const [customWarning, setCustomWarning] = useState<string | null>(null);

  // Quiz panel state
  const [activeItem, setActiveItem] = useState<RoadmapRowItem | null>(null);
  const [activeRoleId, setActiveRoleId] = useState<string | null>(null);
  const [activeCompany, setActiveCompany] = useState("");
  const [activeRoleName, setActiveRoleName] = useState("");

  // Study calendar filter
  const [activeDayFilter, setActiveDayFilter] = useState<string | null>(null);

  const todayIso = formatIsoDate(new Date());

  // Filtered role options for dropdown
  const filteredRoleOptions = roles.filter((r) => {
    const label = `${r.company} — ${r.role}`.toLowerCase();
    return label.includes(roleSearch.toLowerCase());
  });

  // Already-added roleIds (to disable duplicates in dropdown)
  const addedRoleIds = new Set(targets.map((t) => t.roleId));

  const handleSelectRole = (r: Role) => {
    setSelectedRoleId(r.roleId);
    setRoleSearch(`${r.company} — ${r.role}`);
    setShowDropdown(false);
  };

  const handleAddTarget = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoleId) return;
    addTarget(selectedRoleId, deadlineInput || undefined);
    setSelectedRoleId("");
    setRoleSearch("");
    setDeadlineInput("");
  };

  const handleCustomTargetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomError(null);

    if (!customCompany.trim() || !customRole.trim()) {
      setCustomError("Company and Role are required.");
      return;
    }
    if (customCompany.trim().length > 200 || customRole.trim().length > 200) {
      setCustomError("Company and Role must be 200 characters or less.");
      return;
    }

    setIsGeneratingRoadmap(true);
    try {
      const roadmap = await generateRoadmap(
        customCompany.trim(),
        customRole.trim(),
        customJobLink.trim() || undefined
      );

      const slug = customCompany
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      const synthRoleId = `custom-${slug || "target"}-${Date.now()}`;

      const skillsWithIds = roadmap.skills.map((s, i) => ({
        itemId: `custom-${i + 1}-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
        skillName: s.skillName,
      }));

      addTarget(synthRoleId, deadlineInput || undefined, {
        company: customCompany.trim(),
        role: customRole.trim(),
        skills: skillsWithIds,
      });

      setCustomCompany("");
      setCustomRole("");
      setCustomJobLink("");
      setDeadlineInput("");
      setCustomWarning(null);
      setTargetMode("predefined");
    } catch (err: any) {
      setCustomError(err?.message || "Failed to generate roadmap. Please try again.");
    } finally {
      setIsGeneratingRoadmap(false);
    }
  };

  const handleOpenQuiz = (item: RoadmapRowItem, roleId: string) => {
    if (item.status === "verified") return; // already done — no-op
    const t = targets.find((target) => target.roleId === roleId);
    const role = t ? getRoleForTarget(t) : roles.find((r) => r.roleId === roleId);
    setActiveItem(item);
    setActiveRoleId(roleId);
    setActiveCompany(role?.company ?? "");
    setActiveRoleName(role?.role ?? "");
  };

  const handleCloseQuiz = () => {
    setActiveItem(null);
    setActiveRoleId(null);
  };

  const handleQuizPass = (roleId: string, itemId: string) => {
    markVerified(roleId, itemId);
  };

  // Derive all week items for WeekStrip
  const allWeekItems: WeekItem[] = deriveAllWeekItems(targets);

  // Sidebar: sort by ascending completion percentage
  const sortedSidebarTargets = [...targets].sort((a, b) => {
    const roleA = getRoleForTarget(a);
    const roleB = getRoleForTarget(b);
    const totalA = roleA?.skills.length ?? 0;
    const totalB = roleB?.skills.length ?? 0;
    const verA = Object.values(a.progress).filter((s) => s === "verified").length;
    const verB = Object.values(b.progress).filter((s) => s === "verified").length;
    const pctA = totalA > 0 ? verA / totalA : 0;
    const pctB = totalB > 0 ? verB / totalB : 0;
    return pctA - pctB;
  });

  return (
    <div className="min-h-screen flex flex-col bg-graphite text-text-primary">
      {/* ── TOP BAR ───────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-30 bg-graphite/95 backdrop-blur-md border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 space-y-3">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            {/* Brand & Mode Switcher */}
            <div className="flex items-center justify-between sm:justify-start gap-4">
              <div className="flex items-center gap-2.5 flex-shrink-0">
                <div className="w-8 h-8 rounded-lg bg-verified/15 border border-verified/40 flex items-center justify-center text-verified font-mono font-bold text-base shadow-[0_0_12px_rgba(74,222,128,0.2)]">
                  SG
                </div>
                <h1 className="font-space font-bold text-base sm:text-lg tracking-tight flex items-center gap-2">
                  Skill Gauge
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface border border-border text-text-muted">
                    INSTRUMENT PANEL
                  </span>
                </h1>
              </div>

              {/* Mode Toggle Tabs */}
              <div className="flex items-center bg-surface border border-border rounded-lg p-0.5 font-space text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setTargetMode("predefined");
                    setCustomError(null);
                  }}
                  className={`px-3 py-1 rounded-md transition-all cursor-pointer ${
                    targetMode === "predefined"
                      ? "bg-verified text-graphite font-semibold shadow-sm"
                      : "text-text-muted hover:text-text-primary"
                  }`}
                >
                  Predefined Role
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTargetMode("custom");
                    setCustomError(null);
                  }}
                  className={`px-3 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 ${
                    targetMode === "custom"
                      ? "bg-verified text-graphite font-semibold shadow-sm"
                      : "text-text-muted hover:text-text-primary"
                  }`}
                >
                  <span>Custom Target</span>
                  <span className={`text-[9px] font-mono px-1 rounded ${targetMode === "custom" ? "bg-graphite/20 text-graphite" : "bg-verified/20 text-verified"}`}>AI</span>
                </button>
              </div>
            </div>

            {/* Mode A Form: Predefined Role */}
            {targetMode === "predefined" ? (
              <form
                onSubmit={handleAddTarget}
                className="flex flex-1 flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 md:max-w-4xl"
              >
                {/* Role combobox */}
                <div className="relative flex-1 min-w-[220px]">
                  <input
                    type="text"
                    id="role-search"
                    placeholder="Search roles (e.g. Google, Stripe…)"
                    value={roleSearch}
                    onChange={(e) => {
                      setRoleSearch(e.target.value);
                      setSelectedRoleId("");
                      setShowDropdown(true);
                    }}
                    onFocus={() => setShowDropdown(true)}
                    onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
                    autoComplete="off"
                    className="w-full bg-surface border border-border rounded-lg px-3 py-1.5 text-sm font-inter text-text-primary placeholder:text-text-muted focus:outline-none focus:border-verified transition-colors"
                  />
                  {showDropdown && filteredRoleOptions.length > 0 && (
                    <ul className="absolute z-50 mt-1 w-full bg-surface border border-border rounded-xl shadow-2xl overflow-hidden max-h-56 overflow-y-auto">
                      {filteredRoleOptions.map((r) => {
                        const alreadyAdded = addedRoleIds.has(r.roleId);
                        return (
                          <li
                            key={r.roleId}
                            onMouseDown={() => handleSelectRole(r)}
                            className={`px-4 py-2.5 text-sm font-inter cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                              alreadyAdded
                                ? "opacity-50 cursor-not-allowed text-text-muted"
                                : "text-text-primary hover:bg-verified/10 hover:text-verified"
                            }`}
                          >
                            <span>
                              <span className="font-semibold font-space">{r.company}</span>{" "}
                              <span className="text-text-muted">— {r.role}</span>
                            </span>
                            {alreadyAdded && (
                              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-border text-text-muted flex-shrink-0">
                                Added
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {/* Deadline date input */}
                <input
                  type="date"
                  title="Target deadline (optional)"
                  value={deadlineInput}
                  onChange={(e) => setDeadlineInput(e.target.value)}
                  className="w-full sm:w-44 bg-surface border border-border rounded-lg px-3 py-1.5 text-sm font-inter text-text-primary placeholder:text-text-muted focus:outline-none focus:border-verified transition-colors"
                />

                {/* Submit */}
                <button
                  type="submit"
                  disabled={!selectedRoleId || addedRoleIds.has(selectedRoleId)}
                  className="flex items-center justify-center gap-1.5 bg-verified text-graphite font-space font-semibold px-4 py-1.5 rounded-lg text-sm shadow-md hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex-shrink-0 cursor-pointer"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  <span>Add Target</span>
                </button>
              </form>
            ) : (
              /* Mode B Form: Custom Target */
              <form
                onSubmit={handleCustomTargetSubmit}
                className="flex flex-1 flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 md:max-w-4xl"
              >
                <input
                  type="text"
                  placeholder="Company (e.g. Microsoft)"
                  value={customCompany}
                  onChange={(e) => setCustomCompany(e.target.value)}
                  disabled={isGeneratingRoadmap}
                  required
                  className="flex-1 min-w-[140px] bg-surface border border-border rounded-lg px-3 py-1.5 text-sm font-inter text-text-primary placeholder:text-text-muted focus:outline-none focus:border-verified transition-colors disabled:opacity-50"
                />
                <input
                  type="text"
                  placeholder="Role (e.g. Senior Software Engineer)"
                  value={customRole}
                  onChange={(e) => setCustomRole(e.target.value)}
                  disabled={isGeneratingRoadmap}
                  required
                  className="flex-1 min-w-[160px] bg-surface border border-border rounded-lg px-3 py-1.5 text-sm font-inter text-text-primary placeholder:text-text-muted focus:outline-none focus:border-verified transition-colors disabled:opacity-50"
                />
                <input
                  type="text"
                  placeholder="Job posting link (optional, used as extra context)"
                  value={customJobLink}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCustomJobLink(val);
                    if (val.trim() && !val.trim().startsWith("http://") && !val.trim().startsWith("https://")) {
                      setCustomWarning("URL should usually start with http:// or https://");
                    } else {
                      setCustomWarning(null);
                    }
                  }}
                  disabled={isGeneratingRoadmap}
                  className="flex-1 min-w-[180px] bg-surface border border-border rounded-lg px-3 py-1.5 text-sm font-inter text-text-primary placeholder:text-text-muted focus:outline-none focus:border-verified transition-colors disabled:opacity-50"
                />
                <input
                  type="date"
                  title="Target deadline (optional)"
                  value={deadlineInput}
                  onChange={(e) => setDeadlineInput(e.target.value)}
                  disabled={isGeneratingRoadmap}
                  className="w-full sm:w-36 bg-surface border border-border rounded-lg px-3 py-1.5 text-sm font-inter text-text-primary placeholder:text-text-muted focus:outline-none focus:border-verified transition-colors disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={isGeneratingRoadmap || !customCompany.trim() || !customRole.trim()}
                  className="flex items-center justify-center gap-1.5 bg-verified text-graphite font-space font-semibold px-4 py-1.5 rounded-lg text-sm shadow-md hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex-shrink-0 cursor-pointer"
                >
                  {isGeneratingRoadmap ? (
                    <>
                      <svg className="animate-spin h-4 w-4 text-graphite" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      <span>Generating AI Roadmap…</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      <span>Generate Roadmap</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Inline Error and Warning messages for Custom Target */}
          {targetMode === "custom" && (customError || customWarning) && (
            <div className="flex flex-wrap items-center gap-4 text-xs font-inter pt-1 border-t border-border/40">
              {customError && (
                <div className="flex items-center gap-1.5 text-pending font-medium">
                  <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>{customError}</span>
                </div>
              )}
              {customWarning && !customError && (
                <div className="flex items-center gap-1.5 text-pending/80">
                  <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>Note: {customWarning}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* ── MAIN ──────────────────────────────────────────────────────────────── */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col lg:flex-row items-start gap-8">
        {/* Center: roadmap list */}
        <main className="flex-1 w-full min-w-0">
          <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/80">
            <div>
              <h2 className="font-space text-2xl font-bold tracking-tight text-text-primary">
                Target Readiness Roadmap
              </h2>
              <p className="font-inter text-sm text-text-muted mt-0.5">
                Select any open skill to complete its AI verification quiz. Self-checking is disabled.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface border border-border text-xs font-mono text-text-muted">
                <span className="w-2 h-2 rounded-full bg-verified" /> Verified
              </span>
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface border border-border text-xs font-mono text-text-muted">
                <span className="w-2 h-2 rounded-full bg-pending" /> Open Quiz
              </span>
            </div>
          </div>

          {/* Study Calendar */}
          <WeekStrip
            items={allWeekItems}
            activeDayFilter={activeDayFilter}
            onSelectDay={setActiveDayFilter}
          />

          {/* Active filter pill */}
          {activeDayFilter && (
            <div className="mb-6 flex items-center justify-between bg-surface/90 border border-verified/50 px-4 py-3 rounded-xl shadow-md">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-verified animate-pulse shadow-[0_0_8px_rgba(74,222,128,0.6)]" />
                <span className="font-space text-sm font-semibold text-text-primary">
                  {activeDayFilter === todayIso
                    ? "Showing: Today (including overdue open items)"
                    : `Showing: ${formatShortDate(activeDayFilter)}`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveDayFilter(null)}
                className="font-mono text-xs px-3 py-1 rounded-lg bg-border/60 hover:bg-border text-text-primary transition-colors cursor-pointer flex items-center gap-1.5"
              >
                ✕ clear filter
              </button>
            </div>
          )}

          {/* Target sections */}
          {targets.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-12 text-center bg-surface/20">
              <div className="w-12 h-12 rounded-full bg-surface border border-border flex items-center justify-center mx-auto mb-4 text-text-muted">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <h3 className="font-space font-bold text-lg text-text-primary">No Targets Added Yet</h3>
              <p className="font-inter text-sm text-text-muted max-w-md mx-auto mt-1">
                Use the top bar to select a predefined role and start your verification roadmap.
              </p>
            </div>
          ) : (
            targets.map((target) => {
              const role = getRoleForTarget(target);
              if (!role) return null;
              return (
                <TargetSection
                  key={target.roleId}
                  target={target}
                  role={role}
                  activeDayFilter={activeDayFilter}
                  onOpenQuiz={handleOpenQuiz}
                />
              );
            })
          )}
        </main>

        {/* Right sidebar: progress overview */}
        <aside className="w-full lg:w-80 flex-shrink-0 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto border-t lg:border-t-0 lg:border-l border-border bg-surface/30 lg:bg-transparent pt-6 lg:pt-0 lg:pl-6 rounded-xl lg:rounded-none">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-border/80">
              <h3 className="font-space font-bold text-xs tracking-tight text-text-primary uppercase">
                Progress Overview
              </h3>
              <span className="font-mono text-[11px] text-text-muted bg-surface px-2 py-0.5 rounded border border-border">
                Lowest first
              </span>
            </div>

            {sortedSidebarTargets.length === 0 ? (
              <p className="text-sm text-text-muted py-4 font-inter">No active targets tracking.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                {sortedSidebarTargets.map((target) => {
                  const role = getRoleForTarget(target);
                  if (!role) return null;
                  const totalItems = role.skills.length;
                  const verifiedItems = Object.values(target.progress).filter(
                    (s) => s === "verified"
                  ).length;
                  const percentage =
                    totalItems > 0 ? Math.round((verifiedItems / totalItems) * 100) : 0;

                  return (
                    <div
                      key={`sidebar-${target.roleId}`}
                      className="group flex items-center justify-between p-3.5 rounded-xl border border-border bg-surface/60 hover:bg-surface transition-all shadow-sm"
                    >
                      <div className="min-w-0 pr-3 flex-1">
                        <div className="font-space font-bold text-sm text-text-primary truncate group-hover:text-verified transition-colors">
                          {role.company}
                        </div>
                        <div className="font-inter text-xs text-text-muted truncate mt-0.5">
                          {role.role}
                        </div>
                        {target.targetDeadline && (
                          <div className="font-mono text-[10px] text-pending mt-1">
                            Target: {formatShortDate(target.targetDeadline)}
                          </div>
                        )}
                        <div className="mt-2 flex items-center gap-2">
                          <span className="font-mono text-[11px] text-text-muted">
                            <span className="text-text-primary font-medium">{verifiedItems}</span>{" "}
                            / {totalItems} verified
                          </span>
                          <span
                            className={`font-mono text-[10px] px-1.5 rounded font-medium ${
                              percentage === 100
                                ? "bg-verified/20 text-verified"
                                : percentage > 0
                                ? "bg-verified/10 text-verified"
                                : "bg-pending/10 text-pending"
                            }`}
                          >
                            {percentage}%
                          </span>
                        </div>
                      </div>
                      <div className="flex-shrink-0">
                        <Gauge verified={verifiedItems} total={totalItems} size="md" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Legend */}
            <div className="p-3.5 rounded-xl bg-graphite border border-border/60 text-xs text-text-muted space-y-1.5 font-inter">
              <div className="font-space font-semibold text-text-primary text-[11px] uppercase tracking-wider">
                Gauge System
              </div>
              <p>Progress is stored locally in your browser. No sign-in required.</p>
              <div className="pt-1 flex items-center justify-between font-mono text-[10px] border-t border-border/40">
                <span>VERIFIED: #4ADE80</span>
                <span>PENDING: #E8A33D</span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Quiz slide-over */}
      <QuizSlideOver
        item={activeItem}
        roleId={activeRoleId}
        company={activeCompany}
        role={activeRoleName}
        onClose={handleCloseQuiz}
        onPass={handleQuizPass}
      />
    </div>
  );
}
