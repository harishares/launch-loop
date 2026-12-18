import { AuthenticatedShell } from "@/components/AuthenticatedShell";
import { REGISTRATION_GUIDE_STEPS } from "@/lib/constants/journey";
import { CheckCircle2, Clock, FileCheck2 } from "lucide-react";

export default function RegistrationGuidePage() {
  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Business registration guide</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            LaunchLoop never files on your behalf — it tells you what to file, in what order, with
            which documents.
          </p>
        </div>

        <div className="space-y-4">
          {REGISTRATION_GUIDE_STEPS.map((item) => (
            <div key={item.id} className="ll-card p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <FileCheck2 size={18} className="text-emerald-400" />
                    <h2 className="text-base font-semibold">
                      {item.step}. {item.title}
                    </h2>
                  </div>
                  <p className="text-sm text-[var(--text-secondary)]">{item.summary}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {item.docs.map((doc) => (
                      <span
                        key={doc}
                        className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-1 text-xs text-[var(--text-secondary)]"
                      >
                        {doc}
                      </span>
                    ))}
                  </div>
                  <p className="pt-1 text-xs text-[var(--text-muted)]">
                    <CheckCircle2 size={12} className="mr-1 inline text-emerald-400" />
                    {item.officialNote}
                  </p>
                </div>

                <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-1">
                    <Clock size={13} />
                    {item.timeline}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AuthenticatedShell>
  );
}
