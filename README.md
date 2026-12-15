# CodeMaster — Intelligent Learning Assistant

CodeMaster is a full-stack programming learning platform that adapts to each learner's level. It combines structured courses in six languages with a varied exercise bank, an in-browser editor backed by real test execution, an AI tutor, debugging and optimisation tools, live pair programming, and timed interview practice.

- **Live app:** <https://code-master-blond.vercel.app>
- **API health check:** <https://codemaster-api-ovlw.onrender.com/api/health/>

**Team:** Safia Bokreta, Chahinez Khaled, Meriem Djidjeli
**Supervisor:** Mohamed Hadj Ameur

## Contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Architecture](#architecture)
4. [Getting started](#getting-started)
5. [Pages and routes](#pages-and-routes)
6. [How exercises are graded](#how-exercises-are-graded)
7. [AI integration](#ai-integration)
8. [Code execution](#code-execution)
9. [API overview](#api-overview)
10. [Testing](#testing)
11. [Deployment](#deployment)
12. [Security notes](#security-notes)
13. [Design and accessibility](#design-and-accessibility)
14. [Known limitations and future work](#known-limitations-and-future-work)

## Features

### Courses and adaptive learning
- Six tracks (Python, JavaScript, Java, C++, Kotlin, PHP) with 9 chapters each, covering syntax, control flow, functions, collections, OOP and error handling.
- A placement quiz at sign-up and a skill assessment per course set the learner's starting level. Chapter-start quizzes can override the level for that chapter.
- Every chapter has a lecture, revision notes (cheat sheet, key concepts, snippets), exercises, a quiz and a "what next" panel that suggests the logical next step from the learner's progress.
- Course library with search and favourites, a learning path view, standalone articles and verifiable certificates.
- An Elo-style ability score per course is updated after every submission and drives exercise selection, the learning path and recommendations (weakest chapters first).

### Practice and tools
- Nine exercise types: complete the code, predict the output, write your own code, spot the error, explain the code, identify the error, multiple choice, true/false and matching.
- Integrated code editor with server-side execution against visible and hidden test cases, plus hints and instant feedback.
- Coding playground with saveable snippets, a debugger that explains and fixes broken code, and an optimisation reviewer.
- Interview preparation with 12 timed problems, hidden tests and feedback.
- Utility tools: HTTP request tester, SQL playground and a library reference for all six languages.
- Community exercises: learners submit their own exercises and mentors review them.

### Collaboration and progress
- Real-time pair programming: shared editor with chat over WebSockets, driver/navigator roles, and shareable session links.
- Dashboard and progress report per course, chapter and language.
- Gamification: XP (awarded on the first pass only), daily streaks, 15 badges, and a leaderboard filtered by weekly, all-time or streak.
- Daily and weekly personalised challenges generated from the learner's weak spots.
- Mentor dashboard for reviewing community submissions and tracking learners.

### Accounts
- Email and password accounts with JWT authentication (short-lived access token, rotating and blacklisted refresh token) and email verification via 6-digit codes.
- Forgot/reset password with a code or link, change password, change email (confirmation sent to both the old and new address) and account deletion.
- Profile page with avatar upload (stored in the database), editable levels, preferences, badges and certificates.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19 (Create React App), React Router, plain CSS design system with cascade layers, Lucide icons, self-hosted fonts |
| Backend | Python, Django 5, Django REST Framework, SimpleJWT, Django Channels and Daphne (ASGI) |
| Database | PostgreSQL (Neon) in production, SQLite for local development |
| AI | Google Gemini REST API (free tier, optional — the app works without a key) |
| Code execution | Local runner using subprocesses, timeouts and resource limits |
| Email | Brevo API through django-anymail in production, SMTP or console backend locally |
| Static files | WhiteNoise |
| Hosting | Vercel (frontend) and Render Docker runtime (backend) |

## Architecture

```
React 19 (CRA) ── REST / JWT ──▶ Django + DRF ──▶ PostgreSQL / SQLite
      │                             ├─ Gemini REST API (model chain, cache, quota guard)
      └── WebSocket / JWT ──▶ Channels / Daphne
                                    └─ Sandbox runner (Python, Node, g++, Java, PHP)
```

```
backend/
  config/            settings, urls, asgi (HTTP + WebSocket)
  apps/
    accounts/        users, JWT, email codes, profile and avatar
    courses/         courses, chapters, lectures, revision notes, favourites, articles, seed data
    exercises/       9 exercise types, validation, generation, evaluation, submissions, moderation
    assessment/      placement quiz and chapter quizzes
    learning/        progress, adaptive skill, XP, streaks, badges, paths, challenges, leaderboard, certificates, mentor
    ai/              Gemini client, prompts, generators, offline fallbacks, static analysis
    sandbox/         code runner and playground snippets
    collab/          pair programming consumer (driver/navigator)
    interview/       timed coding tests with hidden tests
    tools/           HTTP tester, SQL playground, library catalog
    core/            health endpoint, error format, test suite
frontend/src/
  api/ context/ hooks/ utils/        API client with token refresh, auth and notification contexts
  components/                        layout, UI, editor, chat and exercise components
  pages/                             public, auth, courses, assessment, dashboard, account, learn, tools, mentor
  styles/                            design tokens, layout, components, pages (cascade layers)
  assets/images/                     language icons and illustrations
```

## Getting started

Requirements: Python 3.10+, Node 18+. To execute code locally, the corresponding toolchains need to be installed on the machine (`node`, `g++`, JDK, `php`); the platform still works without them, using cached or built-in content and reference-solution grading.

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                 # then adjust the values
python manage.py migrate
python manage.py seed_content        # 6 courses, 54 chapters, 10 articles, 12 interview problems
python manage.py createsuperuser     # optional; set role to "mentor" in /admin for the mentor dashboard
daphne -b 127.0.0.1 -p 8000 config.asgi:application
```

`daphne` serves both HTTP and WebSocket traffic, which pair programming requires. `python manage.py runserver` also works for everything else.

### Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm start                            # http://localhost:3000
```

In development, verification codes and password-reset messages are printed in the backend terminal. Configure the `EMAIL_*` variables to send real mail.

### Environment variables

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Free key from Google AI Studio. Optional: without it, built-in content and offline fallbacks are used. |
| `GEMINI_MODELS` | Model chain tried in order (default `gemini-3.1-flash-lite,gemini-3.5-flash-lite,gemini-2.5-flash-lite`). |
| `GEMINI_RPM` / `GEMINI_RPD` | Self-imposed limits below the free quota (default 10/min, 450/day). |
| `AI_REVIEW_ON_SUBMIT` | Set to `0` to grade code with tests and static analysis only, saving quota. |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `EMAIL_USE_TLS` | SMTP settings for local or self-hosted mail delivery. |
| `BREVO_API_KEY` | When set, email is sent through the Brevo API instead of SMTP. |
| `DEFAULT_FROM_EMAIL`, `REQUIRE_EMAIL_VERIFICATION` | Sender address and email verification toggle. |
| `EXEC_BACKEND`, `EXEC_TIMEOUT`, `EXEC_WRAPPER` | `local` or `disabled`; per-run time limit; optional isolation wrapper such as `unshare -rn`. |
| `DATABASE_URL` | PostgreSQL connection string; SQLite is used when unset. |
| `DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, `DJANGO_ALLOWED_HOSTS` | Core Django settings. |
| `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, `FRONTEND_URL` | Cross-origin and link settings. |
| `REDIS_URL` | Channel layer for running more than one server process. |
| `REACT_APP_API_URL` (frontend) | Base URL of the REST API, for example `http://127.0.0.1:8000/api`. |

Content can be pre-generated ahead of time to keep the first visit fast:

```bash
python manage.py generate_content --course python --levels Beginner,Intermediate --sleep 6.5
```

## Pages and routes

| Page | Route |
|---|---|
| Landing and home | `/`, `/home` |
| Authentication (login, signup, verify email, forgot/reset password) | `/login`, `/signup`, `/verify-email`, `/forgot-password`, `/reset-password` |
| Dashboard, assessment, progress report | `/dashboard`, `/assessment`, `/progress` |
| Course library, course detail, chapter lecture | `/courses`, `/courses/:courseId`, `/courses/:courseId/:chapterId` |
| Chapter exercises, single exercise, quiz, revision | `/courses/:courseId/:chapterId/exercises`, `.../exercises/:exerciseId`, `.../quiz`, `.../revision` |
| Learning path, tutor, challenges, leaderboard | `/learning-path`, `/tutor`, `/challenges`, `/leaderboard` |
| Playground, debugger, optimizer, API tools | `/playground`, `/debugger`, `/optimizer`, `/api-tools` |
| Pair programming, interview prep | `/pair`, `/pair/:code`, `/interview` |
| Profile, settings, email and password flows | `/profile`, `/settings`, `/editprofile`, `/change-email-profile`, `/change-password-profile`, `/delete-account` |
| Resources, community, mentor, certificate | `/resources`, `/community/new`, `/mentor`, `/certificate/:code` |

## How exercises are graded

| Exercise type | Grading |
|---|---|
| Multiple choice, true/false, matching, identify error | Deterministic. Identify error is 50% line and 50% error kind. |
| Predict output | Exact normalised match, with partial credit per line. |
| Complete the code, write your own code | Visible and hidden unit tests (85%) plus code quality (15%, AI review with static-analysis fallback). Syntax errors score 0. |
| Spot the error | Corrected code passing tests (70%) plus explanation (30%). |
| Explain the code | AI rubric grading, with keyword coverage of key points as fallback. |

The passing score is 60. Answers are never sent to the browser, and wrong multiple-choice or matching attempts only reveal the correct answer on the third try. Each chapter-start quiz can adjust the level used for that chapter.

## AI integration

Gemini is accessed through its REST API on the free tier. Flash-Lite models are tried first because of their larger free quota, and the client falls through the configured model chain on 404, 429 or 5xx responses. Model IDs and limits change from time to time, so check Google AI Studio for current values.

The AI features cover lectures for each level and English register, revision cheat-sheets, chapter exercises, quizzes, daily challenges, tutor chat, explanation grading, code review, error explanation, optimisation advice and interview feedback.

To make the free quota last, responses are cached in the database, content is generated once per chapter and level and reused for every learner, and a per-minute and per-day budget guard stops requests before the quota is hit. Every AI call has a deterministic fallback: a built-in curriculum (9 concepts across 6 languages with runnable snippets), template lectures, generated exercises of all nine types, quizzes, glossary-based tutor answers, error-pattern explanations and static-analysis optimisation. The interface labels such content as "built-in lesson", "offline tutor" or "static analysis".

Generated content is not trusted blindly. Code produced by a model is executed in the sandbox before use, predict-output answers are replaced with the real output, and exercises whose reference solution fails their own tests are discarded. Learner code included in prompts is treated as data and no raw HTML from model output is rendered.

## Code execution

User code runs in a temporary directory with a cleaned environment, a time limit, CPU and file-size limits, and memory limits for interpreted languages. A full run is killed on timeout.

- Available in the production image: Python, JavaScript (Node), C++, Java and PHP.
- Kotlin: the production image does not include the Kotlin compiler, because it needs more memory than a 512 MB free instance provides. When a toolchain is missing, submissions are graded by similarity to the reference solution and the feedback tells the learner that execution is unavailable.
- For local development, any missing toolchain is detected automatically and the same fallback applies.

## API overview

All endpoints live under `/api`. Authentication uses a JWT bearer token unless noted otherwise.

- `auth/` — signup, verify-email, resend-code, login, refresh, logout, me, me/avatar, avatar/:id, password-reset (and confirm), password-code (and confirm), change-password, change-email (and confirm), delete-account
- `courses/` and `courses/:slug/` (favorite, certificate, certificate/eligibility), `favorites/`, `chapters/:id/` (save, lecture, lecture/complete, revision, exercises, quiz)
- `exercises/` (explorer), `exercises/:id/` (hint, test, submit, submissions), `community/exercises/`, `mentor/*`
- `assessment/placement/`, `assessment/quizzes/:id/submit/`, `assessment/status/`
- `dashboard/`, `progress/report/`, `leaderboard/`, `learning-path/`, `challenges/`, `certificates/`
- `ai/chat/`, `ai/sessions/`, `ai/debug/`, `ai/optimize/`, `ai/status/`
- `sandbox/run/`, `sandbox/snippets/`, `tools/http|sql|libraries`, `interview/*`
- `pair/*` and `ws/pair/:code/?token=`, `resources/` (public), `health/` (public)

## Testing

```bash
# Backend: 48 tests
cd backend && python manage.py test apps

# Frontend unit tests
cd frontend && npm test

# Production build
cd frontend && npm run build

# End-to-end: the real React app against a temporary local backend (includes a real WebSocket)
./scripts/e2e.sh
```

The backend suite covers authentication flows, all nine exercise types, the sandbox (timeouts, clean environment, compile errors), SSRF protection in the HTTP tool, adaptive level changes, placement and chapter quizzes, XP, badges, streaks, certificates, mentor permissions, interview deadlines and hidden tests, pair programming with two sockets, and the Gemini client behaviour (caching, model fallback, quota guard, JSON repair) with the HTTP layer mocked.

The frontend tests cover helpers, the async hook, and an integration suite that drives the full React app against a running backend. That suite is skipped during `npm test` unless `CM_E2E=1` is set, which `scripts/e2e.sh` does for you. Note that the script recreates `backend/db.sqlite3` from scratch.

## Deployment

The production deployment uses only free tiers:

- **Frontend:** Vercel, root directory `frontend`, build command `npm run build`, environment variable `REACT_APP_API_URL` pointing to the API. `frontend/vercel.json` rewrites all routes to `index.html` so client-side routing works on refresh.
- **Backend:** Render web service using the Docker runtime. `backend/Dockerfile` is based on `python:3.12-slim-bookworm` and installs the JDK, PHP CLI, Node.js and g++ alongside the Python dependencies. It runs as a non-root user; on startup it runs `collectstatic`, `migrate` and `seed_content`, then starts Daphne on the port provided by Render.
- **Database:** Neon PostgreSQL, connected through `DATABASE_URL`.
- **Email:** Brevo API through `BREVO_API_KEY`.

Production environment variables on Render include `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=0`, `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, `FRONTEND_URL`, `DATABASE_URL`, `GEMINI_API_KEY`, `BREVO_API_KEY`, `DEFAULT_FROM_EMAIL` and `REQUIRE_EMAIL_VERIFICATION=1`.

Because free hosting provides an ephemeral disk and no shell access, avatars are stored in the database and schema migrations run automatically during container startup. The first request after a period of inactivity may take 30 to 60 seconds while the free instance wakes up.

## Security notes

- Code execution uses operating-system limits and a temporary working directory, not a dedicated virtual machine. For stricter isolation, run the app in a locked-down container with `EXEC_WRAPPER="unshare -rn"` or route execution through an external judging service.
- The HTTP tester blocks private, loopback and link-local addresses and re-checks every redirect hop.
- Tokens are kept in `localStorage`, which is simple but sensitive to XSS. The app renders no untrusted HTML, and untrusted content is escaped. HttpOnly cookies are the stricter alternative.
- Email codes are hashed, expire after 15 minutes and lock after five wrong attempts. API endpoints are throttled per scope.
- Passwords are validated for length and common patterns; production should also set a strong `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=0`, the correct allowed hosts and HTTPS.

## Design and accessibility

The interface uses a dark navy background, raised panels and a purple accent reserved for primary actions, progress and the active item. Buttons use navy text on purple for better contrast. Fonts are self-hosted so the app works offline: Bricolage Grotesque for headings, Atkinson Hyperlegible for body text and JetBrains Mono for code. Icons are Lucide and there are no emojis.

Two recurring elements give the interface its structure: the chapter trail, a vertical graph of chapter nodes showing done, next and upcoming chapters, and the chapter journey (Learn, Practice, Quiz, Revise) shown on every chapter page. Signed-in pages share one shell with a grouped sidebar, a sticky top bar with breadcrumbs, XP and streak, and a back button that returns to the actual previous page or a sensible parent on direct visits.

Layout rules include a 4 px spacing scale, fluid headings, a single button system, 44 px touch targets on coarse pointers, visible focus rings, reduced-motion support, and code editors that never widen the page. Pages were checked at 375, 768 and 1440 px widths with no horizontal scrolling or console errors.

## Known limitations and future work

- Chat answers are returned in one response rather than streamed. Pair programming uses driver and navigator roles rather than simultaneous editing.
- Interview mode covers coding tests only, without behavioural questions. Community submissions support multiple choice, true/false and predict-output exercises.
- Lectures and exercises for each level are generated on first use; pre-generating them with `generate_content` makes a demo faster.
- Kotlin exercises run in reference-solution fallback mode on the current 512 MB host.
- Possible next steps: Redis for multi-process deployments, a dedicated sandbox service for stronger code isolation, and automated accessibility and visual regression testing.
