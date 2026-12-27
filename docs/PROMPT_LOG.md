# AI Prompt Engineering Log
## Submission #2 — Detailed Prompt Report

**Project:** Facebook Messenger MVP (Clone)  
**Course:** Software Construction and Development  
**Selected Tech Stack:** React 19 + TypeScript + Vite + Tailwind CSS v4 + Zustand (Frontend) | Node.js + Express + TypeScript + Socket.IO + Prisma ORM v6 + SQLite (Backend) | Zod + Vitest + Supertest + ESLint + Prettier

---

## Prompt 1 — Requirements Analysis, Feature Breakdown & Tech Stack Selection
- **Goal:** Select Facebook Messenger from the project assignment list, categorize core MVP vs. stretch features, compare Meta's real production stack with a practical SCD-compliant stack, and establish software engineering rules before coding.
- **Constraints Applied:** Separate MVP from stretch scope; enforce layered architecture, SOLID principles, strict type safety, security hygiene, and prompt logging.
- **Outcome:** Finalized **Option A (Full-Stack TypeScript)** and committed to **Core MVP** first (Auth, 1-on-1 & group real-time chat, reactions/replies/edit/unsend, media uploads, search, chat customization, presence/typing/read receipts).

## Prompt 2 — Phase 0: Environment Setup, Monorepo & Governance Docs
- **Goal:** Install Node.js LTS & Git, initialize Git repository, create root monorepo scripts, and write `docs/SRS.md`, `docs/ARCHITECTURE.md`, `docs/AI_CONSTRAINTS.md`, and `docs/PROMPT_LOG.md`.
- **Constraints Applied:** Clean repository structure (`shared/`, `server/`, `client/`, `docs/`), strict `.gitignore` preventing secrets/databases/uploads from being committed, documented Mermaid architecture and ER diagrams.
- **Outcome:** Completed. Installed Node.js LTS `v26.15.1` and Git `v2.56.1.2`, initialized repository, committed `chore: scaffold project structure and SCD documentation` (`500c3cb`).

## Prompt 3 — Shared Contracts Package (`@messenger/shared`)
- **Goal:** Define single-source-of-truth TypeScript DTOs, typed Socket.IO event contracts, and Messenger theme definitions.
- **Constraints Applied:** Zero `any`, strict TypeScript compilation, union string types aligned with SQLite schema.
- **Outcome:** Completed. Created `shared/src/types.ts`, `shared/src/socket-events.ts`, `shared/src/themes.ts`, and `shared/src/index.ts`. Built cleanly with `tsc`.

## Prompt 4 — Backend Core, Prisma Schema & Auth/Messaging APIs
- **Goal:** Implement normalized Prisma SQLite schema, repository interfaces & adapters, DI-based services, Zod validators, security/upload middleware, Express routes, and seed script.
- **Constraints Applied:** Strict `routes → controllers → services → repositories` layering, `bcryptjs` password hashing, rotating SHA-256-hashed HTTP-only refresh tokens, MIME allowlist & 10 MB upload cap, centralized error handling (`errorMiddleware` + `AppError`).
- **Outcome:** Completed. Applied Prisma migration `20261220121504_init`, generated Prisma Client `v6.19.3`, and seeded 4 demo accounts (`ali@messenger.demo`, `sara@messenger.demo`, `omar@messenger.demo`, `zara@messenger.demo`, password `Password123!`) plus 3 conversations (`SCD Project Team`, direct Berry chat, direct Ocean chat).

## Prompt 5 — Real-Time Socket.IO Engine & Automated Test Suite
- **Goal:** Build JWT-authenticated Socket.IO gateway with presence, typing, messages, reactions, and read receipts, plus unit, API integration, and real-time socket tests.
- **Constraints Applied:** Isolated `test.db` for integration tests, mocked repositories for unit tests, Zod validation on every socket event, typed `RealtimeEmitter` adapter so REST mutations also broadcast live.
- **Issue Caught & Fixed by Tests:** Integration testing uncovered a real Socket.IO race condition where handlers were attached after `await socket.join(...)` inside `io.on('connection')`. Fixed `server/src/socket/index.ts` to register `conversation` and `message` handlers synchronously on connection before awaiting room joins.
- **Outcome:** Completed. All **5 test files / 17 tests passed** (`unit/auth.service.test.ts`, `unit/message.service.test.ts`, `integration/auth.api.test.ts`, `integration/conversation.api.test.ts`, `integration/socket.test.ts`).

## Prompt 6 — Authentic Facebook Messenger React Frontend
- **Goal:** Build the 3-pane Facebook Messenger web UI (Chats sidebar, Active Now strip, real-time message thread with grouping/replies/reactions/seen avatars, info drawer, Light/Dark mode, 6 themes, profile & group modals).
- **Constraints Applied:** Tailwind CSS v4 class-based dark mode (`@custom-variant dark`), Zustand state stores, silent JWT refresh interceptor, strict TypeScript & ESLint with zero `any`.
- **Outcome:** Completed. `client` passed `tsc --noEmit`, `eslint` (0 errors, 0 warnings), and Vite production build (`dist/assets/index-COxAxlnY.js`, `370.03 kB` gzipped `106.97 kB`).

## Prompt 7 — End-to-End Verification & Documentation
- **Goal:** Run full `typecheck`, `lint`, `test`, `build`, smoke-test running API, finalize `README.md` with 2-window live lab demo guide, and update this log.
- **Verification Results:**
  - `server`: `typecheck` PASS | `lint` PASS (0 errors) | `vitest run` PASS (**5 files, 17/17 tests**) | `build` PASS
  - `client`: `typecheck` PASS | `lint` PASS (0 errors) | `vite build` PASS
  - Live Smoke Test (`node dist/server.js`):
    - `GET /api/health` → `200 OK` (`{"status":"ok","service":"facebook-messenger-mvp"}`)
    - `POST /api/auth/login` (`ali@messenger.demo`) → `200 OK` (JWT returned)
    - `GET /api/conversations` → `200 OK` (`3` seeded conversations returned)
- **Outcome:** Complete and ready for final lab demonstration.

## Prompt 8 — Directory Structure Reorganization (`backend/`, `frontend/`, `shared/`, `docs/`)
- **Goal:** Reorganize the workspace into clearer top-level folders by renaming `server/` → `backend/` and `client/` → `frontend/` while keeping `docs/` and `shared/`.
- **Constraints Applied:** Preserve database (`backend/prisma/dev.db`), environment config, and uploads; update all package names, scripts, `.gitignore`, and documentation references; re-run full verification gates before committing.
- **Outcome:** Completed. Moved `server/` → `backend/` and `client/` → `frontend/`, updated package names/scripts/`.gitignore`/docs, regenerated Prisma Client (`v6.19.3`), and verified `typecheck` (0 errors), `lint` (0 errors), `test` (5/5 files, 17/17 tests), and `build` (all 3 packages green).

## Prompt 9 — Post-MVP Batch 1: Voice Messages, Avatar Uploads, Message Forwarding & Notifications
- **Goal:** Add the top 3 post-MVP Messenger features on top of the clean layered architecture:
  1. **Voice Messages** (in-browser `MediaRecorder`, audio MIME allowlist, `AUDIO` message type, inline waveform player).
  2. **Profile Picture & Group Avatar Uploads** (camera overlays in Profile modal & Chat Info drawer, admin-only group photo updates, live Socket.IO broadcasts).
  3. **Message Forwarding + Sound & Desktop Notifications** (`POST /api/messages/:id/forward`, `isForwarded` Prisma column & migration, multi-chat forward modal, Web Audio API chime & browser Notification API respecting per-chat Mute).
- **Constraints Applied:** Extended `@messenger/shared` first; normalized audio MIME headers with codec suffixes in Multer; preserved strict DI/repository layering; added unit and integration tests.
- **Outcome:** Completed. Applied migration `20261221153427_add_message_forwarding`, rebuilt `@messenger/shared`, and verified `typecheck` (shared, backend + tests, frontend — 0 errors), `lint` (0 errors), `vitest run` (**5/5 files, 20/20 tests passed**), and `build` (all 3 packages green; frontend bundle `389.62 kB`).

## Prompt 10 — Taste Skill Installation, Swagger OpenAPI Docs, Frontend Tests & GUI Overhaul
- **Goal:** Install the `design-taste-frontend` skill (`Leonxlnx/taste-skill`) into `.agents/skills/design-taste-frontend/`, add interactive OpenAPI / Swagger docs (`/api/docs` & `/api/docs.json`), add Vitest + React Testing Library frontend component tests, and apply Taste Skill 2.6 polish across the Messenger UI.
- **Constraints Applied:** Neutral architectural surface hierarchy (`--surface-canvas`, `--surface-panel`, crisp hairline borders), Plus Jakarta Sans + Inter typography, `tabular-nums`, reduced-motion overrides, concise plain-English labels, OpenAPI 3.0.3 schema covering all REST routes.
- **Outcome:** Completed. Installed `design-taste-frontend` into `.agents/skills/`, added Swagger UI at `/api/docs` (`/api/docs.json`), added 3 Vitest + React Testing Library suites, and applied Taste Skill 2.6 polish. Verified `typecheck` (0 errors), `lint` (0 errors), **backend tests (6/6 files, 22/22 tests)**, **frontend tests (3/3 files, 6/6 tests)**, and `build` (all 3 packages green; frontend bundle `391.72 kB`).

## Prompt 11 — Cross-Network Messaging, Direct Invite Links & Responsive Mobile/Desktop UI
- **Goal:** Prepare the application so users on any device or network (LAN or external HTTPS tunnel/host, without deploying yet) can connect and message reliably, and stabilize the UI into an authentic responsive Messenger shell for both mobile and PC.
- **Constraints Applied:** No deployment performed; preserved strict layered architecture; unified single-port mode (`SERVE_FRONTEND=true`); proxy-aware secure cookies; resilient Socket.IO reconnection & resync; touch-friendly mobile actions and `100dvh` safe-area layout.
- **Outcome:** Completed. Added `backend/src/config/cors.ts`, `SERVE_FRONTEND=true` unified single-port mode (`scripts/start-unified.mjs`), proxy-aware cookies, `GET /api/users/by-username/:username`, `ShareConnectModal` (`/?chat=<username>`), Socket.IO reconnection resync + status banner, `NavigationRail`, `PeoplePanel`, slide-over info drawer, smart scroll-to-bottom, and tap-to-reveal message actions. Verified `typecheck` (0 errors), `lint` (0 errors), **backend tests (6/6 files, 23/23 tests)**, **frontend tests (4/4 files, 7/7 tests)**, `build` (all 3 packages green; frontend `413.22 kB`), and unified single-port smoke test (`GET /` 200, `/api/health` 200, unknown `/api/*` 404). No deployment performed.

## Prompt 12 — Persistent Database Media Storage, PostgreSQL Schema & Render Blueprint
- **Goal:** Ensure all accounts, conversations, messages, reactions, receipts, avatars, attachments, and voice notes persist permanently across restarts/redeploys on Render's free tier (while keeping local SQLite dev/tests working seamlessly).
- **Constraints Applied:** Added `StoredFile` binary table to both SQLite (`schema.prisma`) and PostgreSQL (`schema.postgres.prisma`) schemas; switched Multer to `memoryStorage()` + DB persistence via `IFileRepository`/`PrismaFileRepository`; added HTTP `206 Partial Content` Range streaming for mobile audio seeking; made `seed.ts` skip when users already exist; added `render.yaml`, `scripts/render-build.mjs`, `scripts/render-start.mjs`, and `docs/DEPLOY_RENDER.md`.
- **Outcome:** Completed. Applied SQLite migration `20261227121519_add_stored_files`, validated `schema.postgres.prisma`, verified `typecheck` (0 errors), `lint` (0 errors), **backend tests (6/6 files, 23/23 tests including DB media serving & HTTP 206 Range)**, **frontend tests (5/5 files, 8/8 tests)**, and `build` (all 3 packages green). Ready to push to GitHub and deploy via Render Blueprint.

## Prompt 13 — Zero-Card Docker Deployment (Hugging Face Spaces + Neon PostgreSQL)
- **Goal:** Provide a 100% free, zero-credit-card deployment target using Hugging Face Spaces (Docker, 2 vCPU / 16 GB RAM, automatic HTTPS, WebSockets) connected to Neon PostgreSQL.
- **Constraints Applied:** Non-root `user` (uid 1000), port `7860`, OpenSSL + CA certs for Prisma PostgreSQL TLS, `sameSite: secure ? 'none' : 'lax'` cookie handling so sessions work both directly on `*.hf.space` and inside Hugging Face iframes, Hugging Face YAML frontmatter in `README.md`, and step-by-step `docs/DEPLOY_HUGGINGFACE.md`.
- **Outcome:** Completed. Created `Dockerfile`, `.dockerignore`, `docs/DEPLOY_HUGGINGFACE.md`, added Hugging Face Spaces frontmatter to `README.md`, and updated refresh cookie `sameSite` handling. Verified `typecheck` (0 errors), `lint` (0 errors), **backend tests (6/6 files, 23/23 tests)**, **frontend tests (5/5 files, 8/8 tests)**, and `build` (all 3 packages green). Ready to push to GitHub and Hugging Face Spaces.
