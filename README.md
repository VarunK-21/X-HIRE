# X-HIRE - AI Resume Evaluation Platform

Production-ready resume evaluation app with:
- React + Vite frontend
- Supabase Edge Function backend (Hono + Deno)
- OpenAI-powered extraction and analysis
- Candidate evaluation, shortlist, and comparison flows

This README is tailored for GitHub onboarding and local setup.

## What This Project Does

- Evaluates a resume against a job description
- Returns a score, skill match details, and evidence snippets
- Supports candidate shortlist management
- Supports multi-candidate comparison against one JD
- Provides model health checks and cache management endpoints

## High-Level Pipeline (Non-Proprietary Overview)

1. Input intake (resume text + JD text)
2. AI-based structured extraction
3. Skill and domain alignment pass
4. Evidence synthesis for each matched/partial/missing skill
5. Score composition and result packaging
6. Cache write/read for repeat inputs
7. Frontend rendering (summary + detailed breakdown)

This intentionally avoids internal proprietary scoring logic details.

## Tech Stack

- Frontend: React, TypeScript, Vite, Tailwind CSS
- Backend: Supabase Edge Functions, Hono, Deno
- AI: OpenAI API
- Persistence/Cache: Supabase-backed KV helper in Edge Function

## Project Structure

```text
src/
  app/components/
    Dashboard.tsx
    EvaluationResults.tsx
    Compare.tsx
    Shortlisted.tsx
    About.tsx
supabase/functions/
  make-server-83c47fea/index.ts
  server/
    index.tsx
    extraction_prompt_v2.ts
    domain_analysis.ts
    human_summary.ts
    cert_extra_scoring.ts
    overqualification_detection.ts
    kv_store.tsx
utils/supabase/info.tsx
```

## Prerequisites

- Node.js 18+
- npm 9+
- Supabase CLI installed and authenticated
- Supabase project created
- OpenAI API key

## Environment Variables

Create `.env.local` for local frontend development:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Set Supabase Edge Function secrets (remote) for backend:
- `OPENAI_API_KEY`
- `SUPABASE_URL` (if needed by your helper code)
- `SUPABASE_SERVICE_ROLE_KEY` (if needed by your helper code)

## Install and Run

### PowerShell (Windows)

```powershell
# from project root
npm install
npm run dev
```

### Bash (macOS/Linux/Git Bash/WSL)

```bash
# from project root
npm install
npm run dev
```

Vite will print a local URL (usually `http://localhost:5173` or next free port).

## Supabase Setup

### 1) Login and link project

PowerShell:

```powershell
supabase login
supabase link --project-ref <your-project-ref>
```

Bash:

```bash
supabase login
supabase link --project-ref <your-project-ref>
```

### 2) Set function secrets

PowerShell:

```powershell
supabase secrets set OPENAI_API_KEY="sk-..."
```

Bash:

```bash
supabase secrets set OPENAI_API_KEY="sk-..."
```

### 3) Deploy edge function

PowerShell:

```powershell
supabase functions deploy make-server-83c47fea --project-ref <your-project-ref> --use-api
```

Bash:

```bash
supabase functions deploy make-server-83c47fea --project-ref <your-project-ref> --use-api
```

### 4) (Optional) Serve function locally

PowerShell:

```powershell
supabase functions serve make-server-83c47fea --env-file .env.local
```

Bash:

```bash
supabase functions serve make-server-83c47fea --env-file .env.local
```

## Edge Function API

Base:

```text
https://<project-ref>.supabase.co/functions/v1/make-server-83c47fea
```

Routes:
- `GET /health`
- `GET /test-models`
- `POST /extract-pdf`
- `POST /evaluate`
- `GET /evaluation/:id`
- `POST /shortlist`
- `GET /shortlisted`
- `DELETE /shortlist/:id`
- `POST /compare`
- `POST /clear-cache`

## Quick Test (PowerShell)

```powershell
$headers = @{
  Authorization = "Bearer <SUPABASE_ANON_KEY>"
  "Content-Type" = "application/json"
}

Invoke-RestMethod `
  -Uri "https://<project-ref>.supabase.co/functions/v1/make-server-83c47fea/health" `
  -Method GET `
  -Headers $headers
```

## Quick Test (Bash)

```bash
curl -X GET \
  "https://<project-ref>.supabase.co/functions/v1/make-server-83c47fea/health" \
  -H "Authorization: Bearer <SUPABASE_ANON_KEY>" \
  -H "Content-Type: application/json"
```

## Typical User Flow (Tutorial)

1. Open the app and go to `Dashboard`.
2. Paste or upload resume text.
3. Paste or upload JD text.
4. Click `Start Hybrid AI Evaluation`.
5. Review:
   - Overall score
   - Skill Match Details
   - Evidence snippets
   - Recommendations
6. Save candidate to shortlist or compare candidates.

## GitHub Push Checklist

Before pushing:
- Verify `.gitignore` excludes env/secrets and build artifacts
- Ensure no API keys in tracked files
- Keep only intended docs (this repo now keeps `README.md` only)

Suggested first push commands:

PowerShell:

```powershell
git init
git add .
git commit -m "Initial commit: X-HIRE platform"
git branch -M main
git remote add origin https://github.com/<your-user>/<your-repo>.git
git push -u origin main
```

Bash:

```bash
git init
git add .
git commit -m "Initial commit: X-HIRE platform"
git branch -M main
git remote add origin https://github.com/<your-user>/<your-repo>.git
git push -u origin main
```

## Notes

- Current model configuration in backend is set to `gpt-5.2`.
- If results look stale, use `POST /clear-cache` and run a new evaluation.

## License

Proprietary - all rights reserved.
