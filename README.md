# BrainSoma

GCSE Biology, Chemistry and Physics mastery and revision platform.

## Adaptive engine

The adaptive engine is deterministic: approved questions and model answers are stored in Supabase, and hints are built from each question's Key Terms. Runtime AI is not required.

The learning cycle is:

1. Present an approved question.
2. Record rating, response time, answer reveal and number of hints used.
3. Classify the evidence as incorrect, supported correct or independent correct.
4. Route to a prerequisite/easier, parallel or harder approved question.
5. Schedule retrieval and update mastery evidence.
6. Require two consecutive independent successes before `secure` mastery.

Signed-out students can read published content and continue using local progress. Signed-in students also sync attempts, mastery evidence and retrieval dates to their private Supabase rows.

## Content workflow

Questions live in Supabase as **Subject → Topic → Subtopic → Question** (`subjects`, `topics`, `subtopics`, `question_catalog`, read through the `question_bank` view). The schema is `supabase/migrations/20261007120000_question_hierarchy.sql`, which also seeds the 25 AQA topics.

### Exam boards

Every question is stored once in `question_catalog`. `question_placements` has one row for each exam board the question is on, with that board's subtopic, coverage, tier, specification reference and published state (`supabase/migrations/20261228100000_exam_boards.sql`). The site reads `board_question_bank`; `question_bank` is the older, AQA-only view.

- `exam_boards` holds each board and whether its Combined and Triple courses are shown to students. AQA is always shown.
- AQA pages stay at `/biology/...`. Other boards are at `/<board>/biology/...`. Admins who are signed in can open a hidden board at its address to check it.
- A question's progress depends only on its ID, so an answer counts on every board that uses the question.
- `question_catalog` still has its old `subtopic_id`, `qualification`, `tier` and `active` columns. Triggers keep them equal to the AQA placement.

To add a board, open **/admin/boards**, choose **Add exam board**, then upload a spreadsheet with a `Topics` sheet and a `Questions` sheet (download one from any board to see the layout). Import newly written questions as usual, with the board's short code in front of the ID: `EDX-BIO-T03-Q001`.

The authoring source is the BrainSoma standard workbook, one file per subject (e.g. `BrainSoma_Chemistry.xlsx`): a `Guide` sheet plus one sheet per topic (`T1 Atomic Structure`, …). Each topic sheet has a header row with these columns:

`Question ID` · `Legacy ID` · `Subject` · `Unit` · `Topic` · `Subtopic` · `Specification Reference` · `Question` · `Model Answer` · `Marks (1–6)` · `Assessment Objective` · `Qualification` · `Tier` · `Grade` · `Question Type` · `Key Terms` · `Source / Notes`

- `Question ID` is permanent: `BIO|CHEM|PHYS-Tnn-Qnnn` for AQA, with the board's short code in front for any other board, and its prefix and topic must match `Subject` and `Unit`.
- `Unit` (T1, T2, …) decides the topic; the `Topic` text is informational.
- `Subtopic` names become the subtopic cards on each topic page. Numbered ones (`1.2 Cell Division`) sort numerically; the importer warns about unnumbered names mixed in with numbered ones.
- `Assessment Objective` is AO1, AO2 or AO3. Students always meet a topic in AO1 → AO2 → AO3 order, then subtopic order, then sheet row order.
- `Qualification`: `Combined and Separate Science` or `Separate Science only`. `Tier`: `Foundation and Higher`, `Foundation only` or `Higher only`.
- `Key Terms` are separated by semicolons. Hint 1 shows the model answer with every key term blanked out; hint 2 also shows each term's first letter.

Upload a workbook at **/admin/questions/upload**. The importer validates every row first and saves nothing while there are errors. Warnings (missing key terms, unnumbered subtopics, …) don't block the import. Re-uploading updates existing questions by ID and keeps their published/unpublished state.

## Google sign-in

The "Continue with Google" button on `/login` and `/signup` uses Supabase Auth, so no Google keys live in this repo. To switch it on:

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), configure the OAuth consent screen (app name **BrainSoma**), then create an **OAuth client ID** of type *Web application*.
2. Under **Authorised redirect URIs**, add `https://<your-project-ref>.supabase.co/auth/v1/callback` (shown in Supabase under Authentication → Sign In / Providers → Google).
3. In Supabase, open Authentication → Sign In / Providers → **Google**, turn it on, and paste the Client ID and Client Secret.
4. In Supabase, open Authentication → URL Configuration. Set **Site URL** to your live site, and add `https://<your-site>/auth/callback` and `http://localhost:3000/auth/callback` to **Redirect URLs**.

### Showing your own domain on Google's sign-in screen

Without extra setup, Google's sign-in screen says "Sign in to <project-ref>.supabase.co". To make it name the site (e.g. brainsoma.com), set a Google client ID. The site then uses Google's own "Sign in with Google" button and passes the result to Supabase (`signInWithIdToken`):

1. In the same Google OAuth client, add every site address to **Authorised JavaScript origins**, e.g. `https://brainsoma.com`, `https://www.brainsoma.com`, `http://localhost` and `http://localhost:3000`.
2. Set `NEXT_PUBLIC_GOOGLE_CLIENT_ID=<your-client-id>.apps.googleusercontent.com` in `.env.local` and in Vercel's Environment Variables, then redeploy.
3. In Supabase's Google provider settings, make sure this client ID is the Client ID (or is listed under **Authorized Client IDs**).

Google shows the domain the site runs on, so the site must be served from brainsoma.com for that name to appear. To show the name "BrainSoma" as well, complete brand verification on the Google OAuth consent screen.

If `NEXT_PUBLIC_GOOGLE_CLIENT_ID` isn't set, the button falls back to Supabase's redirect flow: students land on `/auth/callback`, which finishes the session and returns them to the page they started from.

## Local development

Create `.env.local` with:

```text
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
# Optional: Google's own sign-in button (see "Google sign-in")
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
```

Admin access to `/admin` is not configured through an environment variable. Admins are rows in the `public.admin_users` table (see `supabase/migrations/20260930120000_admin_roles.sql`). After applying that migration, find your user id in the Supabase dashboard (Authentication → Users) and add yourself from the SQL editor:

```sql
insert into public.admin_users (user_id) values ('your-auth-user-uuid');
```

Only the server-side service-role client can read that table; browser roles have no access to it.

`SUPABASE_SERVICE_ROLE_KEY` is the project's service-role key from the Supabase dashboard (Project Settings → API). It is **not** prefixed with `NEXT_PUBLIC_` and must never be exposed to the browser — it's only read server-side, by the `/api/admin/questions/*` routes (parse, publish, list, edit, publish/unpublish), which use it to bypass RLS and read/write the question bank. Set it in Vercel's Environment Variables for any deployment that needs `/admin` to actually work, in addition to `.env.local` for local development.

Then run:

```bash
npm ci
npm run dev
```

Before merging content or engine changes, run:

```bash
npm test
npm run lint
npm run build
```
