# AI Prompt Engineering Log
## Submission #2 — Detailed Prompt Report

**Project:** Facebook Messenger MVP (Clone)  
**Course:** Software Construction and Development  
**Selected Tech Stack:** React 19 + TypeScript + Vite + Tailwind CSS v4 + Zustand (Frontend) | Node.js + Express + TypeScript + Socket.IO + Prisma ORM + SQLite (Backend) | Zod + Vitest + Supertest + ESLint + Prettier

---

## Prompt 1 — Requirements Analysis, Feature Breakdown & Tech Stack Selection
- **Goal:** Select Facebook Messenger from the project list, list its core vs. stretch features, compare Meta's real production stack with a practical SCD-compliant stack, and establish software engineering rules before coding.
- **Constraints Applied:** Separate MVP from stretch scope; enforce layered architecture, SOLID principles, type safety, security hygiene, and prompt logging.
- **Outcome:** Finalized **Option A (Full-Stack TypeScript)** and committed to **Core MVP** first (Auth, 1-on-1 & group real-time chat, reactions/replies/edit/unsend, media uploads, search, chat customization, presence/typing/read receipts).

## Prompt 2 — Phase 0: Environment Setup, Monorepo & Governance Docs
- **Goal:** Install Node.js LTS & Git, initialize Git repository, create root monorepo scripts, and write `docs/SRS.md`, `docs/ARCHITECTURE.md`, `docs/AI_CONSTRAINTS.md`, and `docs/PROMPT_LOG.md`.
- **Constraints Applied:** Clean repository structure (`shared/`, `server/`, `client/`, `docs/`), strict `.gitignore` preventing secrets/databases/uploads from being committed, documented Mermaid architecture and ER diagrams.
- **Outcome:** *(Updated upon phase verification)*

## Prompt 3 — Shared Contracts Package (`@messenger/shared`)
- **Goal:** Define single-source-of-truth TypeScript DTOs, typed Socket.IO event contracts, and Messenger theme definitions.
- **Constraints Applied:** Zero `any`, strict TypeScript compilation, union string types aligned with SQLite schema.
- **Outcome:** *(Pending)*

## Prompt 4 — Backend Core, Prisma Schema & Auth/Messaging APIs
- **Goal:** Implement normalized Prisma SQLite schema, repository interfaces & adapters, DI-based services, Zod validators, security/upload middleware, Express routes, and seed script.
- **Constraints Applied:** Strict `routes → controllers → services → repositories` layering, `bcryptjs` hashing, rotating refresh tokens, MIME/size upload checks, centralized error handling.
- **Outcome:** *(Pending)*

## Prompt 5 — Real-Time Socket.IO Engine & Automated Test Suite
- **Goal:** Build JWT-authenticated Socket.IO gateway with presence, typing, messages, reactions, and read receipts, plus unit, API integration, and real-time socket tests.
- **Constraints Applied:** Isolated `test.db` for integration tests, mocked repositories for unit tests, Zod validation on every socket event.
- **Outcome:** *(Pending)*

## Prompt 6 — Authentic Facebook Messenger React Frontend
- **Goal:** Build the 3-pane Facebook Messenger web UI (Chats sidebar, Active Now strip, real-time message thread with grouping/replies/reactions/seen avatars, info drawer, Light/Dark mode, 6 themes, profile & group modals).
- **Constraints Applied:** Tailwind CSS v4 class-based dark mode, Zustand state stores, silent JWT refresh interceptor, strict TypeScript & ESLint with zero `any`.
- **Outcome:** *(Pending)*

## Prompt 7 — End-to-End Verification & Documentation
- **Goal:** Run full `typecheck`, `lint`, `test`, `build`, smoke-test running API, finalize `README.md` with 2-window live lab demo guide, and update this log.
- **Outcome:** *(Pending)*
