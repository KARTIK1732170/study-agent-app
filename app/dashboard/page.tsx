import { createClient } from "@/lib/supabase";
import ConceptCard from "@/app/dashboard/ConceptCard";
import TopNav from "@/app/components/TopNav";

type ConceptRow = {
  subject: string | null;
  concept: string | null;
  mastery_level: string | null;
  weak_areas: string[] | null;
  strong_areas: string[] | null;
  next_steps: string[] | null;
  last_updated: string | null;
};

const MASTERY_SCORE: Record<string, number> = {
  Strong: 4,
  Proficient: 3,
  Developing: 2,
  Introduced: 1,
  "In Progress": 0,
};

function calculateStats(rows: ConceptRow[]) {
  const totalConcepts = rows.length;
  const subjects = new Set<string>();
  let totalScore = 0;

  rows.forEach((row) => {
    if (row.subject) subjects.add(row.subject);
    totalScore += MASTERY_SCORE[row.mastery_level ?? "In Progress"] ?? 0;
  });

  const averageScore = totalConcepts > 0 ? totalScore / (totalConcepts * 4) : 0;

  return {
    totalConcepts,
    uniqueSubjects: subjects.size,
    averagePercent: Math.round(averageScore * 100),
  };
}

export default async function DashboardPage() {
  const supabase = createClient();
  const { data: rows } = await supabase.from("concepts").select(
    "subject, concept, mastery_level, weak_areas, strong_areas, next_steps, last_updated"
  );

  const concepts: ConceptRow[] = Array.isArray(rows)
    ? rows.map((row) => ({
        subject: row.subject,
        concept: row.concept,
        mastery_level: row.mastery_level,
        weak_areas: row.weak_areas,
        strong_areas: row.strong_areas,
        next_steps: row.next_steps,
        last_updated: row.last_updated,
      }))
    : [];

  const stats = calculateStats(concepts);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <TopNav />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 rounded-3xl border border-slate-800/80 bg-slate-900/90 p-6 shadow-xl shadow-slate-950/40">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-sky-400/70">Dashboard</p>
              <h1 className="mt-2 text-3xl font-semibold text-white">Study progress</h1>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-3xl border border-slate-800/80 bg-slate-950/90 p-4">
                <p className="text-sm text-slate-400">Total concepts studied</p>
                <p className="mt-2 text-3xl font-semibold text-white">{stats.totalConcepts}</p>
              </div>
              <div className="rounded-3xl border border-slate-800/80 bg-slate-950/90 p-4">
                <p className="text-sm text-slate-400">Unique subjects</p>
                <p className="mt-2 text-3xl font-semibold text-white">{stats.uniqueSubjects}</p>
              </div>
              <div className="rounded-3xl border border-slate-800/80 bg-slate-950/90 p-4">
                <p className="text-sm text-slate-400">Average mastery</p>
                <p className="mt-2 text-3xl font-semibold text-white">{stats.averagePercent}%</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          {concepts.map((concept) => (
            <ConceptCard
              key={`${concept.subject}-${concept.concept}`}
              subject={concept.subject ?? "Unknown"}
              concept={concept.concept ?? "Untitled concept"}
              mastery_level={concept.mastery_level}
              weak_areas={concept.weak_areas}
              strong_areas={concept.strong_areas}
              next_steps={concept.next_steps}
              last_updated={concept.last_updated}
            />
          ))}
        </div>
      </main>
    </div>
  );
}
