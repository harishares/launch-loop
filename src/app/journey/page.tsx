import Link from "next/link";
import { AuthenticatedShell } from "@/components/AuthenticatedShell";
import { getAuthenticatedContext } from "@/lib/auth";
import { TWELVE_STARTUP_STAGES } from "@/lib/constants/journey";
import { CheckCircle2, Circle } from "lucide-react";

export default async function JourneyPage() {
  const { supabase, user } = await getAuthenticatedContext();

  let project: { id: string; title: string } | null = null;
  let milestones: {
    id: string;
    stage_number: number;
    title: string;
    checklist: { id: string; label: string; done: boolean }[];
    status: string;
  }[] = [];

  if (supabase && user) {
    const { data: projs } = await supabase
      .from("projects")
      .select("id, title")
      .eq("owner_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(1);

    project = projs?.[0] || null;
    if (project) {
      const { data: ms } = await supabase
        .from("project_milestones")
        .select("id, stage_number, title, checklist, status")
        .eq("project_id", project.id)
        .order("stage_number");
      milestones = (ms as typeof milestones) || [];
    }
  }

  const stages =
    milestones.length > 0
      ? milestones.map((m) => {
          const done = (m.checklist || []).filter((c) => c.done).length;
          const total = (m.checklist || []).length;
          return {
            stageNumber: m.stage_number,
            title: m.title,
            done,
            total,
            pct: total > 0 ? Math.round((done / total) * 100) : 0,
            status: m.status,
          };
        })
      : TWELVE_STARTUP_STAGES.map((s) => ({
          stageNumber: s.stageNumber,
          title: s.title,
          done: 0,
          total: s.checklist.length,
          pct: 0,
          status: "not_started",
        }));

  const overallPct =
    stages.length > 0
      ? Math.round(stages.reduce((acc, s) => acc + s.pct, 0) / stages.length)
      : 0;

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Startup journey</h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              12 stages · {overallPct}% complete{" "}
              {project ? `for ${project.title}` : "· Create a project to track live checklists"}
            </p>
          </div>
          {project ? (
            <Link
              href={`/projects/${project.id}`}
              className="ll-btn-primary rounded-xl px-4 py-2 text-xs"
            >
              Manage Checklists in {project.title}
            </Link>
          ) : (
            <Link href="/projects" className="ll-btn-primary rounded-xl px-4 py-2 text-xs">
              Create Project
            </Link>
          )}
        </div>

        <div className="ll-card p-5">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-medium">Overall journey progress</span>
            <span className="font-semibold text-emerald-400">{overallPct}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-black/30">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-green-400"
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </div>

        <div className="space-y-3">
          {stages.map((s) => (
            <div key={s.stageNumber} className="ll-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {s.pct === 100 ? (
                    <CheckCircle2 size={18} className="text-emerald-400" />
                  ) : (
                    <Circle size={18} className="text-[var(--text-muted)]" />
                  )}
                  <div>
                    <div className="font-semibold">
                      {s.stageNumber}. {s.title}
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {s.done}/{s.total} checklist items complete
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {s.pct}%
                  </span>
                  <Link
                    href={project ? `/projects/${project.id}` : "/projects"}
                    className="ll-btn-secondary rounded-xl px-3.5 py-1.5 text-xs font-medium"
                  >
                    Open stage
                  </Link>
                </div>
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-black/30">
                <div
                  className="h-full rounded-full bg-emerald-400"
                  style={{ width: `${s.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </AuthenticatedShell>
  );
}
