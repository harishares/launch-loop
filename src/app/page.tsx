import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Cpu,
  Flame,
  Layers,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import { LaunchLoopLogo } from "@/components/LaunchLoopLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { TWELVE_STARTUP_STAGES } from "@/lib/constants/journey";
import { getServerIntegrationStatus } from "@/lib/env";
import { SetupBanner } from "@/components/SetupBanner";

export default function LandingPage() {
  const status = getServerIntegrationStatus();

  return (
    <div className="min-h-screen text-[var(--text-primary)]">
      {/* Floating Pill Navbar matching LaunchLoop visual design */}
      <header className="sticky top-4 z-40 mx-auto max-w-6xl px-4">
        <nav className="flex items-center justify-between rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 px-4 py-2.5 backdrop-blur-xl shadow-lg shadow-black/20">
          <div className="flex items-center gap-8">
            <Link href="/" className="shrink-0">
              <LaunchLoopLogo size="md" />
            </Link>
            <div className="hidden items-center gap-6 text-sm text-[var(--text-secondary)] md:flex">
              <a href="#features" className="transition hover:text-[var(--text-primary)]">
                Features
              </a>
              <a href="#journey" className="transition hover:text-[var(--text-primary)]">
                Journey
              </a>
              <a href="#skillproof" className="transition hover:text-[var(--text-primary)]">
                SkillProof
              </a>
              <a href="#pricing" className="transition hover:text-[var(--text-primary)]">
                Ecosystem
              </a>
              <a href="#faq" className="transition hover:text-[var(--text-primary)]">
                FAQ
              </a>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              href="/auth/login"
              className="px-3 py-1.5 text-sm font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
            >
              Sign in
            </Link>
            <Link
              href="/auth/register"
              className="ll-btn-primary rounded-full px-4 py-2 text-sm"
            >
              Start free
            </Link>
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-12">
        {!status.supabaseConfigured && (
          <div className="mb-8">
            <SetupBanner
              supabaseConfigured={status.supabaseConfigured}
              aiConfigured={status.aiConfigured}
              aiProvider={status.aiProvider}
            />
          </div>
        )}

        {/* Hero Section */}
        <section className="grid items-center gap-12 py-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-emerald)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-primary)]">
              <Sparkles size={14} />
              <span>AI Startup Ecosystem &amp; Execution Platform</span>
            </div>

            <h1 className="text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              From a late-night idea to{" "}
              <span className="bg-gradient-to-r from-emerald-400 to-green-300 bg-clip-text text-transparent">
                investment-ready.
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              <strong className="font-medium text-[var(--text-primary)]">
                Where Ideas Find Their People.
              </strong>{" "}
              Connect Skills. Build Teams. Launch Ideas. LaunchLoop combines evidence-based
              Individual &amp; Project DNA, explainable AI matchmaking, team execution workspaces,
              and the ANGEL / JUDGE / GUIDE Startup Engine.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/auth/register"
                className="ll-btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm"
              >
                <span>Start your loop</span>
                <ArrowRight size={16} />
              </Link>
              <Link
                href="/discover"
                className="ll-btn-secondary inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-medium"
              >
                <span>Explore Discover &amp; Projects</span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-3 text-xs text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-emerald-400" />
                Evidence-backed Individual DNA
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-emerald-400" />
                Triangle AI Startup Engine
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-emerald-400" />
                Row-Level Security &amp; Privacy
              </span>
            </div>
          </div>

          {/* Interactive Architecture Preview Card */}
          <div className="lg:col-span-5">
            <div className="ll-card relative overflow-hidden p-6 shadow-2xl shadow-emerald-950/40">
              <div className="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-emerald-500/15 blur-3xl" />
              <div className="relative space-y-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                    LaunchLoop Pipeline
                  </span>
                  <span className="rounded-full border border-[var(--border-emerald)] bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                    5-Stage Loop
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-1.5 text-center text-[10px] font-medium text-[var(--text-secondary)]">
                  {["Requirements", "Matching", "Collaborate", "Contribute", "Progress"].map(
                    (step, i) => (
                      <div
                        key={step}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-1.5 py-2"
                      >
                        <div className="mb-1 text-emerald-400">0{i + 1}</div>
                        <div className="truncate">{step}</div>
                      </div>
                    )
                  )}
                </div>

                <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      Triangle AI Startup Engine
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">Shared Context</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-2.5">
                      <div className="text-xs font-semibold text-emerald-300">ANGEL</div>
                      <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                        Opportunity finder
                      </div>
                    </div>
                    <div className="rounded-lg border border-rose-500/25 bg-rose-500/10 p-2.5">
                      <div className="text-xs font-semibold text-rose-300">JUDGE</div>
                      <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                        Brutal evaluator
                      </div>
                    </div>
                    <div className="rounded-lg border border-sky-500/25 bg-sky-500/10 p-2.5">
                      <div className="text-xs font-semibold text-sky-300">GUIDE</div>
                      <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                        Execution plan
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-4 py-3 text-xs">
                  <div>
                    <div className="font-medium text-[var(--text-primary)]">
                      Advisory AI Integrity
                    </div>
                    <div className="text-[var(--text-muted)]">
                      No fabricated metrics, citations separated from assumptions
                    </div>
                  </div>
                  <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-400" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Platform Capabilities */}
        <section id="features" className="mt-20 space-y-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Platform Architecture
              </span>
              <h2 className="mt-2 text-3xl font-bold tracking-tight">
                One operating system from first idea to execution.
              </h2>
            </div>
            <p className="max-w-md text-sm text-[var(--text-secondary)]">
              Built for Students, Founders, Developers, Designers, Marketers, Mentors, and Investors
              with role-aware permissions.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Flame,
                title: "ANGEL • JUDGE • GUIDE Engine",
                desc: "Three distinct AI intelligence modes sharing one startup workspace context—plus consolidated Triangle Analysis and persistent follow-up chat.",
              },
              {
                icon: Users,
                title: "Explainable AI Matchmaking",
                desc: "Connects Individual DNA with Project DNA using verified skills, availability, and team gap analysis—always showing why a match is suggested.",
              },
              {
                icon: Layers,
                title: "4-Tier Individual & Project DNA",
                desc: "Distinguishes self-declared, AI-assessed, SkillProof-verified, and project-demonstrated skills with transparent evidence and user challenge controls.",
              },
              {
                icon: Compass,
                title: "Market, Product & Financial Engines",
                desc: "Grounds competitor tracking and TAM/SAM/SOM with explicit source vs assumption tags, product evaluations, and Conservative/Expected/Optimistic unit economics.",
              },
              {
                icon: Target,
                title: "Validation & 7/30/90-Day MVP Builder",
                desc: "Track customer discovery hypotheses, willingness to pay, and editable execution roadmaps tied directly to team tasks and milestones.",
              },
              {
                icon: Cpu,
                title: "Real Team Collaboration Workspace",
                desc: "Kanban task boards, milestone checklists, file attachments, 1:1 and project group messaging, notifications, and measurable contribution logs.",
              },
            ].map((item) => (
              <div key={item.title} className="ll-card p-6 transition hover:border-[var(--border-emerald)]">
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-emerald)] bg-emerald-500/10 text-emerald-400">
                  <item.icon size={20} />
                </div>
                <h3 className="text-base font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 12-Stage Startup Journey matching frame_001.png */}
        <section id="journey" className="mt-24 space-y-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h2 className="max-w-lg text-3xl font-bold tracking-tight">
              A roadmap that ends in funding, not in a feed.
            </h2>
            <p className="max-w-md text-sm text-[var(--text-secondary)]">
              Twelve structured stages. Each one includes actionable checklists, resources,
              validation evidence, and mentor sign-off before you advance.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TWELVE_STARTUP_STAGES.map((stage) => (
              <div key={stage.stageNumber} className="ll-card p-5 transition hover:border-[var(--border-emerald)]">
                <div className="text-xs font-semibold text-emerald-400">
                  Stage {stage.stageNumber}
                </div>
                <div className="mt-1.5 text-base font-semibold">{stage.title}</div>
                <div className="mt-1 text-xs text-[var(--text-muted)]">
                  {stage.checklist.length} checklist items
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Optional SkillProof Section on Homepage (Section 13 requirement) */}
        <section id="skillproof" className="mt-24">
          <div className="ll-card overflow-hidden p-8 md:p-10">
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-emerald)] bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
                  <Award size={14} />
                  <span>Optional Practical Verification</span>
                </div>
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  SkillProof — Prove what you can build, only when you choose.
                </h2>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  Students and builders are never forced to take tests. Whenever you want to upgrade a
                  skill in your Individual DNA from self-declared to practically verified, pick a
                  skill—HTML, CSS, JavaScript, Python, SQL, React, UI/UX, or Digital Marketing—solve a
                  real broken-artifact task, and earn evidence-backed feedback.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    href="/skillproof"
                    className="ll-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm"
                  >
                    <span>Try SkillProof</span>
                    <ArrowRight size={15} />
                  </Link>
                  <Link
                    href="/auth/register"
                    className="ll-btn-secondary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm"
                  >
                    <span>Create Profile First</span>
                  </Link>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5 lg:col-span-5">
                {[
                  "HTML",
                  "CSS",
                  "JavaScript",
                  "Python",
                  "SQL",
                  "React",
                  "UI/UX",
                  "Digital Marketing",
                ].map((skill) => (
                  <div
                    key={skill}
                    className="ll-card-elevated flex items-center justify-between px-3.5 py-2.5 text-xs font-medium"
                  >
                    <span>{skill}</span>
                    <span className="text-emerald-400">Practical task</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Ecosystem Roles */}
        <section id="pricing" className="mt-24 space-y-6">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Built for Every Role
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">
              Role-aware permissions across the startup lifecycle.
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { role: "Students & Builders", desc: "Build verified Individual DNA, join real teams, track contributions, and earn optional SkillProof badges." },
              { role: "Startup Founders", desc: "Define Project DNA, recruit balanced teams, manage milestones, and run ANGEL / JUDGE / GUIDE evaluations." },
              { role: "Mentors", desc: "Guide assigned ventures, review milestone deliverables, and provide structured feedback." },
              { role: "Investors", desc: "Inspect permitted startup profiles, readiness metrics, and exported diligence reports." },
            ].map((card) => (
              <div key={card.role} className="ll-card p-5">
                <h3 className="font-semibold text-[var(--text-primary)]">{card.role}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {card.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mt-24 space-y-6">
          <h2 className="text-2xl font-bold tracking-tight">Frequently Asked Questions</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {[
              {
                q: "Does LaunchLoop fabricate scores or simulate AI when no key is set?",
                a: "No. Every dashboard metric comes directly from database records, and if no AI provider is configured, LaunchLoop displays a clear setup prompt rather than faking results.",
              },
              {
                q: "Are my private startup ideas safe?",
                a: "Yes. Startup workspaces default to private with Supabase Row Level Security enforcing ownership. Your ideas are never used to train external models without explicit consent.",
              },
              {
                q: "Is SkillProof mandatory for students?",
                a: "No. SkillProof is completely optional. Users can declare skills, demonstrate work through projects, or take practical SkillProof challenges whenever they choose.",
              },
              {
                q: "Is AI analysis a guarantee of business success?",
                a: "No. All ANGEL, JUDGE, GUIDE, and financial outputs are advisory decision-support tools grounded in your explicit assumptions and available sources.",
              },
            ].map((item) => (
              <div key={item.q} className="ll-card p-5">
                <h3 className="text-sm font-semibold">{item.q}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
