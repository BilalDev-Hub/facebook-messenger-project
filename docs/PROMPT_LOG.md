# AI Prompt Engineering Log
## Submission #2 — Detailed Prompt Report

| Field | Details |
|---|---|
| **Course** | Software Construction and Development (SCD) |
| **Marks / Deadline** | 20 Marks — Demonstrate in the last lab |
| **Selected Application** | **#10 — Facebook Messenger** (Meta's direct messaging hub) |
| **GitHub Repository (Submission #1)** | [github.com/BilalDev-Hub/facebook-messenger-project](https://github.com/BilalDev-Hub/facebook-messenger-project) |
| **Live Deployed App (HTTPS)** | [facebook-messenger-app-production-37cd96c8.up.railway.app](https://facebook-messenger-app-production-37cd96c8.up.railway.app/) |
| **Live Swagger API Docs** | [facebook-messenger-app-production-37cd96c8.up.railway.app/api/docs](https://facebook-messenger-app-production-37cd96c8.up.railway.app/api/docs) |
| **Live Health Check** | [facebook-messenger-app-production-37cd96c8.up.railway.app/api/health](https://facebook-messenger-app-production-37cd96c8.up.railway.app/api/health) |
| **Tech Stack** | **Frontend:** React 19, TypeScript (strict), Vite, Tailwind CSS v4, Zustand, Socket.IO Client, Lucide React \| **Backend:** Node.js, Express 4, TypeScript (strict), Socket.IO, Prisma ORM v6, SQLite (Dev/Test) & Neon PostgreSQL (Prod) \| **Hosting:** Docker on Railway (HTTPS + WebSockets) \| **Quality & Docs:** Zod, Vitest, React Testing Library, Supertest, Swagger / OpenAPI 3.0.3, ESLint, Prettier |

---

## Software Development Practices Enforced on AI

Before generating application code, explicit engineering rules were authored in [`docs/AI_CONSTRAINTS.md`](AI_CONSTRAINTS.md) to restrict the AI assistant to production-grade software construction practices:

| Practice | Enforcement Rule |
|---|---|
| **Clean Layered Architecture** | Strict `routes → controllers → services → repositories → Prisma` separation; zero Prisma calls inside controllers or socket handlers. |
| **SOLID & Constructor DI** | Single-responsibility modules; services depend on repository interfaces (`IUserRepository`, `IConversationRepository`, `IMessageRepository`, `IBlockRepository`, `IRefreshTokenRepository`, `IFileRepository`) injected via constructors. |
| **Strict Type Safety** | TypeScript `strict: true`, `noUnusedLocals`, `noImplicitReturns`; explicit `any` banned via ESLint (`@typescript-eslint/no-explicit-any: "error"`). |
| **Defensive Validation** | Every REST request and Socket.IO event validated at the boundary with **Zod**; centralized `error.middleware.ts` + `AppError` + `asyncHandler`. |
| **Security by Design** | `bcryptjs` hashing, SHA-256-hashed rotating HTTP-only refresh tokens, proxy-aware `SameSite` cookies, JWT auth on HTTP & WebSockets, Helmet, CORS policy, rate limiting, MIME/size guards, DB-backed media storage (`StoredFile`). |
| **Automated Testing** | Unit tests (mocked repositories), Supertest API integration tests, OpenAPI docs test, live Socket.IO tests, and React Testing Library component tests. |
| **Atomic Git & Traceability** | Scoped conventional commits per milestone; full prompt-to-artifact traceability maintained in this report. |

---

## Chronological Prompt Log (Prompts 1–16)

### Prompt 1 — Requirements Analysis, Feature Breakdown & Tech Stack Selection
- **Goal:** Select Facebook Messenger from the assignment PDF (`Application_by_Code_generator_or_AI.pdf`), separate core MVP vs. stretch features, compare Meta's production stack with a practical SCD-compliant stack, and establish software engineering rules before coding.
- **Constraints Applied:** Separate MVP from post-MVP scope; enforce layered architecture, SOLID principles, strict type safety, security hygiene, and prompt logging.
- **Outcome:** Finalized **Full-Stack TypeScript** and committed to **Core MVP** first (Auth, 1-on-1 & group real-time chat, reactions/replies/edit/unsend, media uploads, search, chat customization, presence/typing/read receipts).

### Prompt 2 — Phase 0: Environment Setup, Monorepo & Governance Docs (`500c3cb`)
- **Goal:** Install Node.js LTS & Git, initialize Git repository, create root monorepo scripts, and write `docs/SRS.md`, `docs/ARCHITECTURE.md`, `docs/AI_CONSTRAINTS.md`, and `docs/PROMPT_LOG.md`.
- **Constraints Applied:** Clean repository structure (`shared/`, `server/`, `client/`, `docs/`), strict `.gitignore` preventing secrets/databases/uploads from being committed, documented Mermaid architecture and ER diagrams.
- **Outcome:** Completed. Installed Node.js LTS `v26.15.1` and Git `v2.56.1.2`, initialized repository, committed `500c3cb` (`chore: scaffold project structure and SCD documentation`).

### Prompt 3 — Shared Contracts Package (`@messenger/shared`) (`79e07fe`)
- **Goal:** Define single-source-of-truth TypeScript DTOs, typed Socket.IO event contracts, and Messenger theme definitions.
- **Constraints Applied:** Zero `any`, strict TypeScript compilation, union string types aligned with the Prisma schema.
- **Outcome:** Completed. Created `shared/src/types.ts`, `shared/src/socket-events.ts`, `shared/src/themes.ts`, and `shared/src/index.ts`. Built cleanly with `tsc`.

### Prompt 4 — Backend Core, Prisma Schema & Auth/Messaging APIs (`b222347`)
- **Goal:** Implement normalized Prisma SQLite schema, repository interfaces & adapters, DI-based services, Zod validators, security/upload middleware, Express routes, and seed script.
- **Constraints Applied:** Strict `routes → controllers → services → repositories` layering, `bcryptjs` password hashing, rotating SHA-256-hashed HTTP-only refresh tokens, MIME allowlist & 10 MB upload cap, centralized error handling (`errorMiddleware` + `AppError`).
- **Outcome:** Completed. Applied Prisma migration `20261220121504_init`, generated Prisma Client, and seeded 4 demo accounts (`ali@messenger.demo`, `sara@messenger.demo`, `omar@messenger.demo`, `zara@messenger.demo`, password `Password123!`) plus 3 sample conversations.

### Prompt 5 — Real-Time Socket.IO Engine & Automated Test Suite (`b222347`)
- **Goal:** Build JWT-authenticated Socket.IO gateway with presence, typing, messages, reactions, and read receipts, plus unit, API integration, and real-time socket tests.
- **Constraints Applied:** Isolated `test.db` for integration tests, mocked repositories for unit tests, Zod validation on every socket event, typed `RealtimeEmitter` adapter so REST mutations also broadcast live.
- **Issue Caught & Fixed by Tests:** Integration testing uncovered a real Socket.IO race condition where handlers were attached after `await socket.join(...)` inside `io.on('connection')`. Fixed `backend/src/socket/index.ts` to register `conversation` and `message` handlers synchronously on connection before awaiting room joins.
- **Outcome:** Completed. All **5 test files / 17 tests passed**.

### Prompt 6 — Authentic Facebook Messenger React Frontend (`eb2fcfb`)
- **Goal:** Build the 3-pane Facebook Messenger web UI (Chats sidebar, Active Now strip, real-time message thread with grouping/replies/reactions/seen avatars, info drawer, Light/Dark mode, 6 themes, profile & group modals).
- **Constraints Applied:** Tailwind CSS v4 class-based dark mode (`@custom-variant dark`), Zustand state stores, silent JWT refresh interceptor, strict TypeScript & ESLint with zero `any`.
- **Outcome:** Completed. Passed `tsc --noEmit`, `eslint` (0 errors, 0 warnings), and Vite production build (`370.03 kB`, gzipped `106.97 kB`).

### Prompt 7 — End-to-End Verification & Initial Documentation (`f5cca15`)
- **Goal:** Run full `typecheck`, `lint`, `test`, `build`, smoke-test running API, finalize `README.md` with 2-window live lab demo guide, and update this log.
- **Verification Results:**
  - `server`: `typecheck` PASS | `lint` PASS (0 errors) | `vitest run` PASS (**5 files, 17/17 tests**) | `build` PASS
  - `client`: `typecheck` PASS | `lint` PASS (0 errors) | `vite build` PASS
  - Live Smoke Test: `GET /api/health` → `200 OK`, `POST /api/auth/login` → `200 OK`, `GET /api/conversations` → `200 OK` (3 seeded conversations).
- **Outcome:** Core MVP completed and verified.

### Prompt 8 — Directory Structure Reorganization (`backend/`, `frontend/`, `shared/`, `docs/`) (`f4f2bb1`)
- **Goal:** Reorganize the workspace into clearer top-level folders by renaming `server/` → `backend/` and `client/` → `frontend/` while keeping `docs/` and `shared/`.
- **Constraints Applied:** Preserve database (`backend/prisma/dev.db`), environment config, and uploads; update all package names, scripts, `.gitignore`, and documentation references; re-run full verification gates before committing.
- **Outcome:** Completed. Moved `server/` → `backend/` and `client/` → `frontend/`, regenerated Prisma Client, and verified `typecheck`, `lint`, `test` (5/5 files, 17/17 tests), and `build` all green.

### Prompt 9 — Fix Unit Test Literal Type Narrowing & Enable Test Typechecking (`a862379`)
- **Goal:** Resolve a TypeScript error reported in `backend/tests/unit/message.service.test.ts` line 85 and ensure IDE/CI typechecking covers test files.
- **Constraints Applied:** Zero `any`, preserve strict return-type fidelity in mocked repositories.
- **Outcome:** Completed. Narrowed the mocked `getParticipantRole` return value using `'MEMBER' as const` and added `backend/tsconfig.test.json`.

### Prompt 10 — Post-MVP Batch 1: Voice Messages, Avatar Uploads, Forwarding & Notifications (`84d7ccb`)
- **Goal:** Implement the top 3 post-MVP Messenger features on top of the clean layered architecture:
  1. **Voice Messages** (in-browser `MediaRecorder`, audio MIME allowlist, `AUDIO` message type, inline waveform player).
  2. **Profile Picture & Group Avatar Uploads** (camera overlays in Profile modal & Chat Info drawer, admin-only group photo updates, live Socket.IO broadcasts).
  3. **Message Forwarding + Sound & Desktop Notifications** (`POST /api/messages/:id/forward`, `isForwarded` Prisma column & migration, multi-chat forward modal, Web Audio API chime & browser Notification API respecting per-chat Mute).
- **Constraints Applied:** Extended `@messenger/shared` first; normalized audio MIME headers with codec suffixes in Multer; preserved strict DI/repository layering; added unit and integration tests.
- **Outcome:** Completed. Applied migration `20261221153427_add_message_forwarding`, verified `typecheck` (0 errors), `lint` (0 errors), `vitest run` (**5/5 files, 20/20 tests**), and `build` (frontend bundle `389.62 kB`).

### Prompt 11 — Taste Skill, Swagger OpenAPI Docs, Frontend Tests & GUI Overhaul (`7a48e51`, `9982dea`)
- **Goal:** Install the `design-taste-frontend` skill (`Leonxlnx/taste-skill`) into `.agents/skills/design-taste-frontend/`, add interactive OpenAPI / Swagger docs (`/api/docs` & `/api/docs.json`), add Vitest + React Testing Library frontend component tests, and apply Taste Skill 2.6 polish across the Messenger UI.
- **Constraints Applied:** Neutral architectural surface hierarchy (`--surface-canvas`, `--surface-panel`, crisp hairline borders), Plus Jakarta Sans + Inter typography, `tabular-nums`, reduced-motion overrides, concise plain-English labels, OpenAPI 3.0.3 schema covering all REST routes.
- **Outcome:** Completed. Added Swagger UI + OpenAPI 3.0.3 (`backend/src/docs/openapi.ts`, `backend/tests/integration/docs.api.test.ts`), frontend test suite (`frontend/vitest.config.ts`), and Taste Skill 2.6 overhaul. Verified `typecheck`, `lint`, **backend tests (6/6 files, 22/22)**, **frontend tests (3/3 files, 6/6)**, and `build` (frontend bundle `391.72 kB`).

### Prompt 12 — Cross-Network Messaging, Invite Links & Responsive Mobile/Desktop UI (`918cdff`)
- **Goal:** Enable messaging across any device or network (LAN or external HTTPS host/tunnel, without deploying yet) and stabilize the UI into an authentic responsive Messenger shell for both mobile and PC.
- **Constraints Applied:** No deployment performed yet; unified single-port mode (`SERVE_FRONTEND=true`); proxy-aware cookies; resilient Socket.IO reconnection & resync; touch-friendly mobile actions and `100dvh` safe-area layout.
- **Outcome:** Completed. Added `backend/src/config/cors.ts`, `0.0.0.0` binding, `trust proxy`, `scripts/start-unified.mjs`, `GET /api/users/by-username/:username`, `ShareConnectModal` (`/?chat=<username>`), reconnection resync + status banner, `NavigationRail`, `PeoplePanel`, slide-over info drawer, smart scroll-to-bottom button, and tap-to-reveal message actions. Verified `typecheck`, `lint`, **backend tests (6/6 files, 23/23)**, **frontend tests (4/4 files, 7/7)**, `build` (frontend `413.22 kB`), and unified single-port smoke test.

### Prompt 13 — Dark Mode Input Contrast Fix & Mobile Voice Note Fallback (`442818a`)
- **Goal:** Fix typed text becoming invisible (white text on white focused input) in Dark Mode and resolve mobile HTTP LAN "this browser is not supported" errors when sending voice notes.
- **Constraints Applied:** Maintain WCAG contrast across Light/Dark modes and dark browser autofill; preserve live `MediaRecorder` on HTTPS while degrading gracefully on insecure HTTP mobile browsers.
- **Outcome:** Completed. Fixed focused input classes (`dark:focus:bg-[#181a1f]`) and dark autofill CSS across `AuthView.tsx`, `ShareConnectModal.tsx`, `ChatSidebar.tsx`, and `PeoplePanel.tsx`; added native mobile audio capture fallback (`<input type="file" accept="audio/*" capture>`), expanded mobile audio MIME allowlist (`aac`, `x-m4a`, `3gpp`, `amr`, etc.), and added `MessageComposer.test.tsx`. Verified all checks green (**frontend tests: 5/5 files, 8/8**).

### Prompt 14 — Persistent Database Media Storage, PostgreSQL Schema & Render Blueprint (`6aac80c`)
- **Goal:** Ensure all accounts, conversations, messages, reactions, receipts, avatars, attachments, and voice notes survive container restarts/redeploys with a single cloud database (while keeping local SQLite dev/tests working seamlessly).
- **Constraints Applied:** Added `StoredFile` binary table (`Bytes`) to both `backend/prisma/schema.prisma` (SQLite) and `backend/prisma/schema.postgres.prisma` (PostgreSQL); switched Multer to `memoryStorage()` + `IFileRepository`/`PrismaFileRepository`; added HTTP `206 Partial Content` Range streaming in `UploadController.serve` for mobile audio seeking; made `seed.ts` skip when `prisma.user.count() > 0` so restarts never overwrite user data.
- **Outcome:** Completed. Applied SQLite migration `20261227121519_add_stored_files`, validated `schema.postgres.prisma`, added `render.yaml`, `scripts/render-build.mjs`, `scripts/render-start.mjs`, and `docs/DEPLOY_RENDER.md`. Verified `typecheck`, `lint`, **backend tests (6/6, 23/23)**, **frontend tests (5/5, 8/8)**, and `build`.

### Prompt 15 — Zero-Card Docker Deployment Packaging (`573b1d2`)
- **Goal:** Package the application as a portable, zero-credit-card Docker container connected to Neon PostgreSQL after rejecting Render's \$1 card-verification hold and Hugging Face Spaces' paid-only Docker tier.
- **Constraints Applied:** Multi-stage production `Dockerfile` exposing port `7860`, OpenSSL + CA certificates for Prisma PostgreSQL TLS, `.dockerignore`, and environment-aware refresh cookie `sameSite: secure ? 'none' : 'lax'` handling behind HTTPS reverse proxies.
- **Outcome:** Completed. Created `Dockerfile`, `.dockerignore`, and `docs/DEPLOY_HUGGINGFACE.md`, updated refresh cookie handling, and verified `typecheck`, `lint`, tests, and production builds.

### Prompt 16 — Live Production Deployment on Railway (Docker) + Neon PostgreSQL (`3d3fa3e`)
- **Goal:** Deploy the containerized full-stack application to **Railway** (free trial, no credit card) backed by **Neon PostgreSQL** (`AWS US West 2`), resolve container build issues, and verify live HTTPS operation across PC and mobile.
- **Issue Caught & Fixed During Build:** Railway's initial Docker build failed at step 3/11 with `useradd: UID 1000 is not unique` because `node:22-bookworm-slim` already includes a built-in `node` user with UID 1000. Fixed `Dockerfile` (`3d3fa3e`) to use `USER node` and `--chown=node:node`.
- **Production Configuration:** Set Railway environment variables (`DATABASE_URL` = Neon PostgreSQL, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `NODE_ENV=production`, `SERVE_FRONTEND=true`, `DB_PROVIDER=postgresql`, `CLIENT_URL=*`).
- **Outcome:** **LIVE & VERIFIED.** Container built cleanly and status switched to **`● Online`** at [`https://facebook-messenger-app-production-37cd96c8.up.railway.app/`](https://facebook-messenger-app-production-37cd96c8.up.railway.app/). Confirmed working live by the user with HTTPS mobile voice recording, real-time messaging across networks, and permanent Neon PostgreSQL persistence.

---

## Final Verification & Quality Matrix

| Check | Scope | Command | Result |
|---|---|---|---|
| **TypeScript Strict Check** | `shared`, `backend` (+ tests), `frontend` | `npm.cmd run typecheck` | PASS (0 errors) |
| **ESLint (Zero `any`)** | `backend`, `frontend` | `npm.cmd run lint` | PASS (0 errors) |
| **Backend Unit & Integration Tests** | 6 test files (`23` tests) | `npm.cmd run test -w backend` | PASS (**23/23**) |
| **Frontend Component Tests** | 5 test files (`8` tests) | `npm.cmd run test -w frontend` | PASS (**8/8**) |
| **Production Build** | `shared`, `backend`, `frontend` | `npm.cmd run build` | PASS |
| **PostgreSQL Schema Validation** | `backend/prisma/schema.postgres.prisma` | `npx.cmd prisma validate --schema=backend/prisma/schema.postgres.prisma` | PASS |
| **Live Production Health Check** | Railway HTTPS deployment | `GET /api/health` | PASS (`200 OK`) |

### Automated Test Suite Inventory

- **Backend (`backend/tests/` — 6 files, 23 tests):**
  - `backend/tests/unit/auth.service.test.ts` — Unit tests with mocked repositories (register, login, duplicate email, token rotation)
  - `backend/tests/unit/message.service.test.ts` — Unit tests with mocked repositories (send, block checks, edit, unsend, forward)
  - `backend/tests/integration/auth.api.test.ts` — Supertest REST API auth lifecycle & cookie rotation
  - `backend/tests/integration/conversation.api.test.ts` — Conversations, groups, message mutations, media uploads & HTTP `206` Range streaming
  - `backend/tests/integration/docs.api.test.ts` — Swagger UI (`/api/docs`) & OpenAPI 3.0.3 JSON (`/api/docs.json`)
  - `backend/tests/integration/socket.test.ts` — Real `socket.io-client` multi-user messaging, typing, reactions & read receipts
- **Frontend (`frontend/src/tests/` — 5 files, 8 tests):**
  - `frontend/src/tests/AuthView.test.tsx` — Sign-in / registration forms and dark-mode contrast-safe inputs
  - `frontend/src/tests/ForwardMessageModal.test.tsx` — Multi-conversation message forwarding selection
  - `frontend/src/tests/MessageBubble.test.tsx` — Message rendering, reactions, reply preview, forwarded badge & tombstone state
  - `frontend/src/tests/MessageComposer.test.tsx` — Text send, quick emoji, and voice recording / native mobile audio fallback
  - `frontend/src/tests/ShareConnectModal.test.tsx` — Shareable invite link (`/?chat=<username>`) display & copy

---

## Final Lab Demonstration Guide

1. **Open the live HTTPS app** on **PC** and **Mobile Phone** (even on different networks / mobile data):
   [`https://facebook-messenger-app-production-37cd96c8.up.railway.app/`](https://facebook-messenger-app-production-37cd96c8.up.railway.app/)
2. **Sign in with two demo accounts** (Password: `Password123!`):
   - Window / Device 1: **Ali Khan** (`ali@messenger.demo`)
   - Window / Device 2: **Sara Ahmed** (`sara@messenger.demo`)
   *(Additional seeded accounts: `omar@messenger.demo`, `zara@messenger.demo` — or register a new account live.)*
3. **Demonstrate real-time & rich features:**
   - Instant cross-network messaging, **Active Now** presence, **typing indicator**, and **mini Seen avatars**.
   - **Reactions**, **quoted replies**, **edit**, **unsend for everyone**, and **message forwarding**.
   - **Live HTTPS voice note recording** directly from mobile + inline playback with Range seeking.
   - **6 chat themes**, **custom nicknames**, **profile/group avatar uploads**, **Light / Dark mode**, and **shareable invite links** (`/?chat=ali_khan`).
4. **Show interactive API documentation & architecture:**
   - Open [`/api/docs`](https://facebook-messenger-app-production-37cd96c8.up.railway.app/api/docs) to demonstrate the OpenAPI 3.0.3 Swagger UI.
   - Open [`/api/health`](https://facebook-messenger-app-production-37cd96c8.up.railway.app/api/health) to confirm backend availability.
   - Refresh the page or restart the Railway container to prove permanent persistence in **Neon PostgreSQL**.
