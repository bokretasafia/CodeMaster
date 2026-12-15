# CodeMaster — Intelligent Learning Assistant

AI-powered, adaptive programming-learning platform (React + Django REST + Google Gemini).
Teams: Safia Bokreta · Chahinez Khaled · Meriem Djidjeli — supervisor: Mohamed Hadj Ameur.

> **TL;DR** — The uploaded repo's `backend/` folder was **empty** and the frontend only had static/mock screens, so I
> **rebuilt the project from scratch** (clean architecture, real backend, real data) and implemented **every feature found in the four PDFs
> and the repo description — including the optional / wish-list ones.**
> **Update 2 — UI redesign:** the frontend now has one cohesive design system (navy `#031344` + purple `#B75CFF` kept), no emojis, a chapter *trail* and
> *journey* as its signature elements, a "what next?" flow after every lecture, a back arrow on every nested page, and it is responsive from 375 px to 1440 px
> (measured, see §11).

---

## 1. What I found and what I decided

| Finding in the uploaded repo | Decision |
|---|---|
| `backend/` was empty (no Django code at all) | Wrote the whole backend (10 Django apps, 45 tests). |
| Frontend pages used hard-coded data (dashboard, quiz, profile…) and some screens were never routed (verify e-mail, reset password…) | Rewrote the JS with an API layer, auth context, protected routes; **every screen is routed and wired to real data**. |
| Auth kept the e-mail in `localStorage` and had a "public profile by e-mail" idea | Replaced with JWT (short-lived access + rotating/blacklisted refresh). No endpoint exposes another user's profile. |
| CSS referenced `url('/src/assets/images/image.svg')` (does not resolve in a CRA build) | Replaced together with all legacy CSS (see next row). |
| ~50 global CSS files with colliding selectors (`.title`, `.navbar`, `body {…}` defined in several files; three font families; fixed pixel layouts that overflowed at 375 px — 9 of 17 pages scrolled sideways) | Replaced by **one design system** in `src/styles/` using CSS cascade layers (`@layer reset, base, layout, components, pages, utilities`), so precedence is explicit and no file-import order can break styling. Your images and palette are kept. |
| "Use the best free LLM" | **Gemini (Google AI Studio free tier)**, Flash-Lite family first (see §5). Works with **no key at all** thanks to offline fallbacks. |

> The UI was checked in a real headless Chrome (screenshots + automated horizontal-overflow and console-error checks at 375, 768 and 1440 px on 20 pages), and by the 46 backend + 16 frontend tests (11 drive the real React app against the real server).

---

## 2. Feature coverage (traceability to your documents)

### Report ("Intelligent Learning Assistant")
| Requirement | Where it lives |
|---|---|
| Adaptive engine: programming **and English** level at sign-up, editable later | `accounts.User`, `EditProfile`; lectures/exercises are generated per level, "simple English" register for English = Beginner |
| 9 exercise types per chapter | `apps/exercises` — Complete the Code, Predict Output, Write Your Own Code, Spot the Error, Explain the Code, Identify Error, MCQ, True/False, Match |
| Real-time feedback = static analysis + unit tests + LLM | `exercises/evaluation.py`, `ai/static.py`, `sandbox/runner.py`, `ai/generators.py` |
| Progress dashboards (levels, chapters, per-language) | `Dashboard`, `ProgressReport` |
| LLM latency → caching & fallbacks; batching / pre-generation | DB response cache, model chain, daily budget guard, offline fallbacks, `manage.py generate_content` |
| Limitation "future: collaborative features" | Pair programming (real-time) is implemented |

### "Suggested pages for Group Project" (list 1)
| # | Page | Route |
|---|---|---|
| 1 | Learning Path (roadmap by goal) | `/learning-path` |
| 2 | AI Tutor | `/tutor` (+ chapter assistant on lecture/revision pages) |
| 3 | Personalised Challenges (daily/weekly, from weak spots) | `/challenges` |
| 4 | Error Debugging & Explanation | `/debugger` |
| 5 | Coding Playground (write, run, **save** snippets) | `/playground` |
| 6 | Pair Programming (real-time + chat) | `/pair`, `/pair/:code` |
| 7 | Leaderboard & Streaks | `/leaderboard` |
| 9 | Code Optimization & Best Practices | `/optimizer` |
| 10 | Interview Prep & Coding Test (timed) | `/interview` |
| 11 | API & External Tools (HTTP tester, SQL, libraries) | `/api-tools` |

(The PDF numbering skips #8, so there is nothing to implement for it.)

### "Suggested pages" (list 2) and "Website Pages"
Home `/home` · Auth (login/signup/verify e-mail/forgot password) · Dashboard · **Skill Assessment** `/assessment` ·
**Course Library** `/courses` (search + favourites) · **Course Detail** `/courses/:slug` (overview, lessons, Start/Resume, add to favourites, certificate) ·
**Learning page** (lecture + integrated code editor + LLM chat) · **Quiz** (placement + chapter-start quiz) · **Revision** (cheat-sheet, key concepts, snippets, related exercises/articles **+ LLM chat** = "Module Detail") ·
**Progress Report** `/progress` · **Profile** (settings, progress, **saved modules**, preferences, badges, certificates) · **Resources** `/resources` (articles) · About Us.

> I could not see which items were marked pink (wish-list) in the PDFs, so **all** of them are built.

### Items from the repo description / "future work"
Initial skill assessment ✔ · difficulty adjusts to performance (Elo-style ability per course) ✔ · code editor with execution ✔ ·
filterable exercise explorer ✔ · quiz generation ✔ · analytics + benchmarking vs community ✔ · code review/optimisation ✔ ·
**gamification** (XP, streaks, 15 badges, leaderboards) ✔ · **certification** (verifiable, printable certificates) ✔ ·
**community exercises** (users propose, mentors approve) ✔ · **mentor/teacher dashboard** ✔.

Settings flows from your design — Forgot / Change password, Change e-mail (codes to **both** old and new address), Delete account, and all the "successful …" screens — are all real.


---

## 3. Architecture

```
React 19 (CRA) ──REST/JWT──▶ Django 5/6 + DRF ──▶ SQLite (Postgres-ready)
      │                          │  ├─ Gemini REST (model chain, cache, quota guard)
      └──WebSocket (JWT)──▶ Channels/Daphne  └─ Sandbox runner (python, node, g++, java, kotlin, php)
```

```
backend/
  config/            settings, urls, asgi (HTTP + WebSocket)
  apps/
    accounts/        users, JWT, e-mail codes, profile/avatar
    courses/         courses, chapters, lectures, revision notes, favourites, articles + curriculum seed (offline fallback)
    exercises/       9 exercise types, validation, generation, evaluation engine, submissions, community moderation
    assessment/      placement quiz + chapter quiz
    learning/        progress, adaptive skill, XP/streaks/badges, learning paths, challenges, leaderboard, report, certificates, mentor
    ai/              Gemini client, prompts, generators, offline fallbacks, static analysis, chat/debug/optimise endpoints
    sandbox/         code runner + playground snippets
    collab/          pair programming (Channels consumer, driver/navigator)
    interview/       timed coding tests (12 problems, hidden tests)
    tools/           HTTP tester (SSRF-safe), SQL playground, libraries
    core/            health endpoint, error format, 45 tests
frontend/src/
  api/ context/ hooks/ utils/        client with token refresh, auth + notification contexts
  components/{layout,ui,editor,chat,exercises}
  pages/{public,auth,courses,assessment,dashboard,account,learn,tools,mentor}
  assets/images/                     ← your original images
  styles/{tokens,layout,components,pages}.css + index.css   ← the design system (cascade layers)
```

---

## 4. Quick start

**Backend** (Python 3.10+)
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env            # then edit (see table below)
python manage.py migrate
python manage.py seed_content   # 6 courses x 9 chapters, 10 articles, 12 interview problems
python manage.py createsuperuser # optional: then set role=mentor in /admin to see the Mentor dashboard
daphne -b 127.0.0.1 -p 8000 config.asgi:application    # HTTP + WebSocket   (or: python manage.py runserver — no pair programming)
```
**Frontend** (Node 18+)
```bash
cd frontend
cp .env.example .env            # REACT_APP_API_URL=http://127.0.0.1:8000/api
npm install
npm start                       # http://localhost:3000
```
In development e-mails (verification code, reset link) are **printed in the backend terminal**. Put SMTP settings in `.env` for real mail.

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Free key from <https://aistudio.google.com/apikey>. **Optional** — without it the platform runs on built-in content. |
| `GEMINI_MODELS` | Model chain tried in order (default `gemini-3.1-flash-lite,gemini-3.5-flash-lite,gemini-2.5-flash-lite`). Check AI Studio for current IDs. |
| `GEMINI_RPM` / `GEMINI_RPD` | Self-imposed limits below the free quota (default 10/min, 450/day). |
| `AI_REVIEW_ON_SUBMIT` | `0` = grade code with tests + static analysis only (saves quota). |
| `EMAIL_*`, `DEFAULT_FROM_EMAIL`, `REQUIRE_EMAIL_VERIFICATION` | SMTP / e-mail verification toggle. |
| `EXEC_BACKEND`, `EXEC_TIMEOUT`, `EXEC_WRAPPER` | `local` / `disabled`; per-run time limit; optional isolation wrapper e.g. `unshare -rn`. |
| `REDIS_URL` | Channel layer for >1 server process (also `pip install channels_redis`). |

**Pre-generate AI content** (respects the free-tier pace): `python manage.py generate_content --course python --levels Beginner,Intermediate --sleep 6.5`

---

## 5. The LLM (free, and what it does)

**Choice: Gemini via Google AI Studio's free tier** (what the report already used, no credit card, JSON mode, long context). Flash-Lite models are tried first
because they have the most generous free quota; the chain falls through on 404/429/5xx. Google doesn't publish stable numbers, so verify current
model IDs/limits in AI Studio. Free-tier prompts may be used by Google to improve its products — don't send private data. The free tier isn't offered in some regions (EU/UK/CH).

**LLM is used for:** lectures per level/English register · revision cheat-sheets · the 9 exercises per chapter · quizzes · daily challenges · tutor chat ·
explanation grading · code review · error explanation · optimisation advice · interview feedback · article drafts.

**Making a free quota last (≈450 calls/day):** DB response cache · lazily generate **once per (chapter, level)** and reuse for everybody ·
a hard daily/min budget guard (never reaches 429) · pre-generation command · every call has a deterministic fallback.

**Never trust the LLM blindly:** generated code is **executed** in the sandbox — predict-output answers are overwritten with the real output, and
exercises whose reference solution fails their own tests are discarded. User code in prompts is delimited and flagged as *data* (prompt-injection guard). Markdown from the model is rendered with raw HTML **disabled**.

**Offline fallbacks (no key / quota used / network down):** built-in curriculum (9 concepts × 6 languages, all 36 runnable snippets executed in tests),
template lectures, generated exercises of all 9 types, quizzes, glossary-based tutor answers, error-pattern explanations, static-analysis optimiser.
The UI labels such content ("built-in lesson", "offline tutor", "static analysis").

---

## 6. How exercises are graded

| Type | Grading |
|---|---|
| MCQ / True-False / Match / Identify Error | deterministic (Identify Error = 50 % line + 50 % error kind) |
| Predict Output | exact normalised match, partial credit by line |
| Complete the Code / Write Your Own | unit tests in the sandbox (visible + **hidden** tests) 85 % + code quality 15 % (LLM review, else static analysis); syntax errors score 0 |
| Spot the Error | corrected code must pass tests (70 %) + explanation (30 %) |
| Explain the Code | LLM rubric grading, else keyword coverage of key points |

Passing score is 60. XP is awarded on the **first** pass only (no farming). Answers are never sent to the browser; wrong MCQ/match attempts don't reveal the key until the 3rd try.
**Adaptive logic:** each user has an `ability` (0‑1) per course updated Elo-style after every submission; it selects the exercise set (Beginner/Intermediate/Advanced),
and the chapter-start quiz can override the level for that chapter. The learning path, recommendations and challenges use the same signals (weakest chapters first).

---

## 7. Security notes (read before deploying)

* **Code execution is not a real sandbox** — it uses time/CPU/file/memory limits, a clean environment and temp dirs. Fine for a course project; for production run inside a locked-down container
  (`EXEC_WRAPPER="unshare -rn"` removes network) or swap `sandbox.runner.run_code` for Judge0/Piston.
* HTTP tester blocks private/loopback/link-local addresses and re-checks every redirect hop (a DNS-rebinding race is theoretically possible; put it behind an egress proxy in production).
* JWTs are stored in `localStorage` (simple, but XSS-sensitive); the app renders no untrusted HTML. Move to HttpOnly cookies if you need stricter protection.
* E-mail codes are hashed, expire in 15 min and lock after 5 wrong attempts. All endpoints are throttled per scope.
* Set a real `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=0`, `ALLOWED_HOSTS`, HTTPS and a production database/ASGI server before going live.

---

## 8. API overview (all under `/api`, JWT bearer unless noted)

`auth/` signup · verify-email · resend-code · login · refresh · logout · me (+avatar) · password-reset(+confirm) · password-code(+confirm) · change-password · change-email(+confirm) · delete-account  
`courses/`, `courses/:slug/` (+favorite, certificate, certificate/eligibility) · `favorites/` · `chapters/:id/` (+save, lecture, lecture/complete, revision, exercises, quiz)  
`exercises/` (explorer) · `exercises/:id/` (+hint, test, submit, submissions) · `community/exercises/` · `mentor/*`  
`assessment/placement/`, `assessment/quizzes/:id/submit/`, `assessment/status/`  
`dashboard/` · `progress/report/` · `leaderboard/?scope=weekly|all|streak` · `learning-path/` · `challenges/` (+new) · `certificates/` (+public verify)  
`ai/chat/`, `ai/sessions/`, `ai/debug/`, `ai/optimize/`, `ai/status/` · `sandbox/run/`, `sandbox/snippets/` · `tools/http|sql|libraries` · `interview/*` · `pair/*` + `ws/pair/:code/?token=` · `resources/` (public) · `health/` (public)

---

## 9. Tests and what is (not) verified

```bash
cd backend  && python manage.py test apps          # 46 tests (~45 s)
cd frontend && npm test                             # 5 unit tests (the 11 e2e tests are skipped)
cd frontend && npm run build                        # production build; must say "Compiled successfully"
./scripts/e2e.sh                                    # 16 tests: React app ⇄ real backend incl. a real WebSocket
```
* ✅ **Verified by running them:** auth flows, all 9 exercise types end-to-end, sandbox (timeouts, clean env, compile errors), SQL/HTTP tool hardening (SSRF), adaptive level changes,
  placement/chapter quizzes, XP/badges/streaks/certificates, mentor permissions, interview deadlines & hidden tests, real-time pair programming (two sockets), Gemini client behaviour
  (caching, model fallback, quota guard, JSON repair — with the HTTP layer mocked), and the React app driving the real API; the production build compiles with zero warnings.
* ⚠️ **Not verified (couldn't in my environment):** (1) **live Gemini calls** — no outbound access; the client follows the public REST format and is covered by mocked tests, so run `curl http://127.0.0.1:8000/api/health/` then try the AI Tutor once with your key and adjust `GEMINI_MODELS` if an ID differs;
  (2) **Kotlin and PHP execution** — those toolchains weren't installed (Python, JavaScript, Java, C++ were: 36 snippets verified); without them those languages fall back to comparing with the reference solution and say so in the feedback;
  (3) **real SMTP delivery**; (4) **visual rendering** in a browser (see §1).

## 10. UI design system (frontend/src/styles)

**Direction.** Dark midnight canvas, raised navy surfaces, purple only for primary actions, progress and the active item. Buttons use **navy text on purple** because white on `#B75CFF` only reaches 3.5:1 contrast while navy reaches 5.1:1. Fonts are self-hosted (work offline): *Bricolage Grotesque* for headings, *Atkinson Hyperlegible* for body text (designed for legibility — a good fit for learners reading in a second language) and *JetBrains Mono* for code. Icons are Lucide (`react-icons/lu`); there are no emojis.

**Signature elements.** The **chapter trail** (git-graph style vertical line of chapter nodes: done / up next / to do) on the course page and learning path, and the **chapter journey** (Learn → Practice → Quiz → Revise) shown on every chapter page.

**Navigation.** One shell for every signed-in page (`AppLayout`): sidebar grouped into Learn / Practice / You (becomes a drawer below 1024 px), sticky top bar with back arrow, breadcrumbs and XP/streak. Public pages use `PublicLayout`, auth pages `AuthLayout`.

**Back arrow.** `BackButton` goes to the real previous page (browser history) and falls back to a sensible parent when the page was opened directly. It is on every nested page (chapter, lecture, exercises, exercise, quiz, revision, tools, settings flows, articles, pair room…).

**After the lecture.** The lecture page shows a "what next" panel *before and after* you press **Mark as done**: the best next step as the main button (exercises → chapter quiz → next chapter / revision, chosen from your progress) plus the alternatives, previous/next lecture buttons, and a sticky "Mark as done" bar. Exercise pages offer **Next exercise** after a pass.

**Rules used.** 4 px spacing scale, a type scale with fluid headings, two surface tiers, one button system, 44 px touch targets on coarse pointers, visible focus rings, `prefers-reduced-motion` respected, tables scroll inside their own container, code editors never widen the page.

## 11. Responsive audit (before → after, measured in headless Chrome)

| | Before | After |
|---|---|---|
| Pages with sideways scroll at 375 px (of 17 tested) | **9** (profile was 1157 px wide) | **0** (of 20) |
| Pages with sideways scroll at 768 px / 1440 px | profile overflowed even at 1440 px | **0 / 0** |
| Console errors while loading pages | — | **0** |
| Font families on screen | 3 (Times fallback, Poppins, Inter) | 3 purposeful roles, self-hosted |
| Lecture page | no next step, no back arrow, content scrolled inside a fixed box | reading column + sticky AI panel, next-step panel, back arrow |

The audit scripts are in your project history, not shipped; to repeat it, serve `frontend/build` and open each route at 375/768/1440 px in Chrome DevTools.

## 12. Known limitations / next steps
* Chat answers are not streamed (one request per answer). Pair programming is driver/navigator (no simultaneous editing/OT).
* Interview mode covers coding tests only (no behavioural Q&A); the community form supports MCQ, True/False and Predict-Output.
* Lectures/exercises for each level are generated on first use; pre-generate with `generate_content` for a snappy demo.
* Production runs in Docker (`backend/Dockerfile`): Python, Node, g++, Java and PHP ship in the image; Kotlin is omitted because its JVM compiler exceeds Render's 512 MB free instance (Kotlin exercises fall back to reference-solution comparison).
* Next: Postgres + Redis, WCAG audit with real screen-reader testing, Playwright visual regression tests.
