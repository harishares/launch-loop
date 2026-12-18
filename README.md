# LaunchLoop — Where Ideas Find Their People

**Connect Skills. Build Teams. Launch Ideas.**

LaunchLoop is a full-stack AI-powered startup ecosystem and execution platform built with **Next.js (App Router, TypeScript)**, **Tailwind CSS**, **Supabase (PostgreSQL, Auth, RLS, Storage)**, and a **configurable server-side AI orchestration layer** (`ANGEL`, `JUDGE`, `GUIDE`, `TRIANGLE ANALYSIS`, Market Research, Product Evaluation, MVP Planning, and SkillProof).

## Architecture Overview

- **Landing & Brand System (`src/app/page.tsx`, `src/app/globals.css`)**: Dark obsidian-emerald theme with light/dark toggle, 12-stage Startup Journey preview, and optional SkillProof showcase.
- **Auth & Role Onboarding (`src/app/auth/*`, `src/app/onboarding`)**: Supabase Auth (Email/Password + Google/GitHub/LinkedIn OAuth), role selection (`student`, `founder`, `developer`, `designer`, `marketer`, `mentor`, `investor`), and Row-Level Security enforcement.
- **Individual DNA (`src/app/profile`)**: 4-tier evidence-based skills (`self_declared`, `ai_assessed`, `practically_verified`, `project_demonstrated`), assessment challenge support, and per-skill visibility controls.
- **Projects, Project DNA & Collaboration (`src/app/projects`, `src/app/discover`, `src/app/messages`, `src/app/notifications`)**: Explainable matchmaking (`src/lib/matchmaking.ts`), position publishing, application review, Kanban tasks, 12-stage milestone checklists, measurable contribution logs, 1:1/group messaging, and notifications.
- **AI Startup Engine (`src/app/startup-engine`)**:
  - **ANGEL** (Opportunity Finder), **JUDGE** (Brutally Honest Evaluator), **GUIDE** (Execution Strategist), and **TRIANGLE ANALYSIS** with persistent follow-up chat.
  - **Market Research Engine** (explicit separation of verified external sources vs assumptions; optional `TAVILY_API_KEY`).
  - **Product/Service Evaluation**, **Financial Scenario Engine** (`src/lib/financial.ts`), **Validation Experiments**, **7/30/90-day MVP Roadmap**, and **Printable PDF Reports**.
- **Optional SkillProof (`src/app/skillproof`)**: Practical challenges evaluated statically server-side (never executing untrusted user code on the server) that update Individual DNA with evidence.

## Setup Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   ```bash
   cp .env.local.example .env.local
   ```
   Fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only, required for permanent account deletion)
   - At least one AI provider key (`GEMINI_API_KEY`, `OPENAI_API_KEY`, or `OLLAMA_BASE_URL`)
   - Optional: `TAVILY_API_KEY` for live cited market research search results.
3. **Apply Supabase SQL migrations:**
   Run the two SQL files in order inside your Supabase SQL Editor:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_and_triggers.sql`
4. **Run locally:**
   ```bash
   npm run dev
   ```
5. **Run tests & production build:**
   ```bash
   npm test
   npm run typecheck
   npm run build
   ```
