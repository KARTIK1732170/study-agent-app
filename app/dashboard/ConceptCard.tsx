"use client";

import { useState } from "react";

type ConceptCardProps = {
  subject: string;
  concept: string;
  mastery_level: string | null;
  weak_areas: string[] | null;
  strong_areas: string[] | null;
  next_steps: string[] | null;
  last_updated: string | null;
};

const SUBJECT_COLORS: Record<string, string> = {
  Physics: "bg-blue-500",
  Biology: "bg-emerald-500",
  Mathematics: "bg-violet-500",
  "Computer Science": "bg-orange-500",
  Chemistry: "bg-red-500",
};

const MASTERY_STYLES: Record<string, string> = {
  Strong: "bg-emerald-500 text-slate-950",
  Proficient: "bg-sky-500 text-slate-950",
  Developing: "bg-amber-500 text-slate-950",
  Introduced: "bg-violet-500 text-slate-950",
  "In Progress": "bg-slate-500 text-slate-100",
};

const MASTERY_SCORES: Record<string, number> = {
  Strong: 4,
  Proficient: 3,
  Developing: 2,
  Introduced: 1,
  "In Progress": 0,
};

function normalizeList(value: string[] | null | undefined) {
  if (!value) return [];
  return Array.isArray(value) ? value.filter(Boolean) : [];
}

export default function ConceptCard(props: ConceptCardProps) {
  const [expanded, setExpanded] = useState(false);
  const subjectColor = SUBJECT_COLORS[props.subject] ?? "bg-slate-500";
  const masteryLabel = props.mastery_level ?? "In Progress";
  const masteryStyle = MASTERY_STYLES[masteryLabel] ?? MASTERY_STYLES["In Progress"];
  const score = MASTERY_SCORES[masteryLabel] ?? 0;
  const progress = Math.round((score / 4) * 100);
  const strongAreas = normalizeList(props.strong_areas);
  const weakAreas = normalizeList(props.weak_areas);
  const nextSteps = normalizeList(props.next_steps);
  const updatedAt = props.last_updated
    ? new Date(props.last_updated).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "Unknown";

  return (
    <article className="overflow-hidden rounded-3xl border border-slate-800/90 bg-slate-900/80 shadow-sm shadow-slate-950/10">
      <button
        type="button"
        className="w-full px-6 py-5 text-left"
        onClick={() => setExpanded((value) => !value)}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className={`inline-flex rounded-full px-3 py-1 text-sm font-semibold text-white ${subjectColor}`}>
                {props.subject || "Unspecified"}
              </span>
              <span className="rounded-full border border-slate-700 bg-slate-950/80 px-3 py-1 text-sm text-slate-300">
                {props.concept}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-400">
              <span className={`rounded-full px-3 py-1 font-semibold ${masteryStyle}`}>
                {masteryLabel}
              </span>
              <span>Updated {updatedAt}</span>
            </div>
          </div>
          <div className="flex min-w-[14rem] flex-col gap-2">
            <div className="flex items-center justify-between text-sm text-slate-400">
              <span>Progress</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-sky-500 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
      </button>

      {expanded ? (
        <div className="border-t border-slate-800/90 bg-slate-950/95 px-6 py-5 text-sm text-slate-300">
          {strongAreas.length > 0 ? (
            <div className="mb-4">
              <p className="mb-2 text-xs uppercase tracking-[0.24em] text-slate-500">Strong areas</p>
              <div className="flex flex-wrap gap-2">
                {strongAreas.map((area) => (
                  <span key={area} className="rounded-full bg-emerald-500/15 px-3 py-1 text-emerald-300">
                    {area}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {weakAreas.length > 0 ? (
            <div className="mb-4">
              <p className="mb-2 text-xs uppercase tracking-[0.24em] text-slate-500">Weak areas</p>
              <div className="flex flex-wrap gap-2">
                {weakAreas.map((area) => (
                  <span key={area} className="rounded-full bg-rose-500/15 px-3 py-1 text-rose-300">
                    {area}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {nextSteps.length > 0 ? (
            <div>
              <p className="mb-2 text-xs uppercase tracking-[0.24em] text-slate-500">Next steps</p>
              <div className="flex flex-wrap gap-2">
                {nextSteps.map((step) => (
                  <span key={step} className="rounded-full bg-sky-500/10 px-3 py-1 text-sky-300">
                    {step}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
