# Facebook Messenger — Software Construction & Development Project

A full-stack **Facebook Messenger** web clone built with strict **Software Construction & Development (SCD)** best practices, clean layered architecture, real-time WebSockets, automated testing, permanent cloud PostgreSQL persistence, and documented AI engineering constraints.

---

## Live Deployment

| Resource | Link |
|---|---|
| **Live Web App (PC & Mobile HTTPS)** | [https://facebook-messenger-app-production-37cd96c8.up.railway.app/](https://facebook-messenger-app-production-37cd96c8.up.railway.app/) |
| **Interactive API Docs (Swagger UI)** | [https://facebook-messenger-app-production-37cd96c8.up.railway.app/api/docs](https://facebook-messenger-app-production-37cd96c8.up.railway.app/api/docs) |
| **Health Check Endpoint** | [https://facebook-messenger-app-production-37cd96c8.up.railway.app/api/health](https://facebook-messenger-app-production-37cd96c8.up.railway.app/api/health) |
| **GitHub Repository** | [https://github.com/BilalDev-Hub/facebook-messenger-project](https://github.com/BilalDev-Hub/facebook-messenger-project) |

> Hosted via **Docker on Railway** (automatic HTTPS + WebSockets) backed by **Neon PostgreSQL** — all accounts, chats, reactions, avatars, attachments, and voice notes persist permanently across restarts.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, TypeScript (strict), Vite, Tailwind CSS v4 (class-based Dark Mode), Zustand, Socket.IO Client, Lucide React |
| **Backend** | Node.js, Express 4, TypeScript (strict), Socket.IO, Prisma ORM v6 |
| **Database** | **Neon PostgreSQL** (production) & **SQLite** (local dev/tests), including DB-backed binary `StoredFile` media storage |
| **Hosting & Runtime** | Docker on **Railway** (unified single-port serving, automatic HTTPS/TLS, WebSockets) |
| **Shared Contracts** | `@messenger/shared` — single source of truth for DTOs, chat themes & typed Socket.IO events |
| **API Documentation** | OpenAPI 3.0.3 & interactive **Swagger UI** (`/api/docs`, `/api/docs.json`) |
| **Validation & Security** | Zod, `bcryptjs`, JWT access + rotating SHA-256-hashed HTTP-only refresh tokens, Helmet, CORS, rate limiting, Multer memory/MIME/size guards |
| **Testing & Quality** | Vitest, **React Testing Library**, Supertest, `socket.io-client`, ESLint (zero `any`), Prettier |

---

## Features Implemented

1. **Authentication & Profiles** — Register, login (email or username), logout, silent JWT refresh token rotation, edit profile (`displayName`, `bio`, `showActiveStatus`), block/unblock users.
2. **Real-Time 1-on-1 & Group Messaging** — Instant WebSocket messaging via Socket.IO, paginated message history, group creation with admin roles, rename group, add/remove members, leave group, system event messages.
3. **Rich Message Interactions** — Quoted replies, emoji reactions (`❤️ 😂 😮 😢 😠 👍`), edit own text messages, delete for me / unsend for everyone, quick emoji button (default 👍), full emoji picker popover.
4. **Persistent Media & File Sharing** — Upload images (`JPEG/PNG/GIF/WebP`) & documents (`PDF/TXT/ZIP/DOC/DOCX`) up to **10 MB**, persisted permanently in the database (`StoredFile` table) with HTTP **`206 Partial Content` Range streaming**, inline image previews with clickable lightbox, downloadable file cards, Shared Media gallery in the Info Drawer.
5. **Presence, Typing & Read Receipts** — Live online/offline presence (multi-tab aware), live typing indicators, Sent (`✓`), Delivered (`✓✓`), and Seen mini recipient avatars.
6. **Search & Customization** — Search people to start chats, filter conversations, search messages inside a conversation, Inbox / Archived tabs, mute/pin/archive, 6 Messenger color themes, custom quick emoji, custom nicknames, and global Light / Dark mode (contrast-verified).
7. **Voice Messages (Mobile + Desktop)** — Record live audio notes directly from the composer via `MediaRecorder` on HTTPS (with automatic native `<input type="file" accept="audio/*" capture>` fallback on insecure HTTP LAN browsers), expanded mobile audio MIME allowlist (`aac`, `m4a`, `3gpp`, `amr`, `webm`, `ogg`, `mp4`, `mpeg`, `wav`), and inline waveform-style playback with seeking.
8. **Profile & Group Avatar Uploads** — Upload custom profile photos and admin-managed group avatars, synced in real time to all connected participants and persisted in PostgreSQL.
9. **Message Forwarding & Notifications** — Forward text, photos, files, or voice notes to multiple chats with a `Forwarded` badge; Web Audio notification chime & optional browser desktop notifications that respect per-chat Mute.
10. **Cross-Network Messaging & Invite Links** — Network-agnostic backend (`0.0.0.0`), flexible CORS for LAN/HTTPS hosts, unified single-port serving (`npm run start:unified`), exact `@username` lookup, shareable invite links (`/?chat=<username>`), and automatic Socket.IO reconnection + resync with status banner.
11. **Responsive Mobile & Desktop Shell** — Authentic Messenger desktop left rail (`Chats`, `People`, `Archived`, `Invite`, theme toggle, profile) and mobile bottom tab bar, `100dvh` safe-area layout, slide-over info drawer on tablets/phones, smart scroll-to-bottom button, and tap-to-reveal message actions on touch devices.
12. **Interactive API Docs** — Full **OpenAPI 3.0.3** specification served live at `/api/docs` (Swagger UI) and `/api/docs.json`.

---

## Project Structure

```
Facebook Messenger/
├── docs/
│   ├── SRS.md                 # Functional & Non-Functional Requirements (v2.0)
│   ├── ARCHITECTURE.md        # Layered Architecture, Socket flow & ER Diagrams (Mermaid)
│   ├── AI_CONSTRAINTS.md      # Engineering rules restricting AI to best practices
│   ├── PROMPT_LOG.md          # Complete SCD Submission #2 prompt engineering report
│   ├── DEPLOY_RENDER.md       # Alternative Render Blueprint deployment guide
│   └── DEPLOY_HUGGINGFACE.md  # Alternative Hugging Face Spaces Docker guide
├── scripts/
│   ├── start-unified.mjs      # Unified single-port runner (API + SPA + WebSockets)
│   ├── render-build.mjs       # Cloud build script (SQLite/PostgreSQL aware)
│   └── render-start.mjs       # Cloud start script (db push + idempotent seed + serve)
├── shared/                    # Shared TypeScript DTOs, themes & Socket.IO contracts
├── backend/                   # Clean layered backend (routes -> controllers -> services -> repositories)
│   ├── prisma/                # SQLite & PostgreSQL schemas, migrations & idempotent seed script
│   ├── src/                   # App factory, Swagger OpenAPI, middleware, DI services, repos, Socket.IO
│   └── tests/                 # Unit, API integration, Swagger & Socket.IO tests (6 files, 23 tests)
├── frontend/                  # Responsive 3-pane Facebook Messenger React UI
│   └── src/tests/             # Vitest + React Testing Library tests (5 files, 8 tests)
├── Dockerfile                 # Multi-stage production container (Railway / port 7860)
├── .dockerignore              # Excludes dev DBs, node_modules, and build caches
└── render.yaml                # Alternative Render Blueprint configuration
```

---

## Quick Start (Local Development)

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Migrate & Seed Database (SQLite)
```bash
npm run db:migrate -- --name init
npm run db:seed
```

### 3. Run Both Backend & Frontend
```bash
npm run dev
```
> **Windows PowerShell tip:** If `npm` is blocked by execution policy, use `npm.cmd run dev` instead (or run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once).

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:4000` (`GET /api/health`)
- **Interactive API Docs (Swagger UI):** `http://localhost:4000/api/docs` (raw JSON at `/api/docs.json`)

### 4. Unified Single-Port Mode (Ready for LAN / Cross-Network Tunnels)
```bash
npm run start:unified
```
Serves the built frontend, REST API, DB-backed media (`StoredFile` with HTTP `206` Range support), and Socket.IO WebSockets together on one port (`http://localhost:4000` and your LAN IPv4 address printed in the terminal).

### 5. Production Cloud Deployment (Railway + Neon PostgreSQL)
The active production deployment uses the root [`Dockerfile`](Dockerfile) on **Railway** (no credit card required on trial) connected to a free **Neon PostgreSQL** database:
- Set environment variables: `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `NODE_ENV=production`, `SERVE_FRONTEND=true`, `DB_PROVIDER=postgresql`, `CLIENT_URL=*`.
- On startup, `scripts/render-start.mjs` automatically applies `backend/prisma/schema.postgres.prisma` (`prisma db push`), runs the idempotent seed (only when the database is empty), and serves the built SPA + API + WebSockets on port `7860`.
- Alternative deployment guides: [docs/DEPLOY_RENDER.md](docs/DEPLOY_RENDER.md) and [docs/DEPLOY_HUGGINGFACE.md](docs/DEPLOY_HUGGINGFACE.md).

---

## Demo Accounts (Password: `Password123!`)

| Name | Email | Username |
|---|---|---|
| Ali Khan | `ali@messenger.demo` | `ali_khan` |
| Sara Ahmed | `sara@messenger.demo` | `sara_ahmed` |
| Omar Raza | `omar@messenger.demo` | `omar_raza` |
| Zara Malik | `zara@messenger.demo` | `zara_malik` |

### Live Lab Demo Guide
1. **Cross-Network (Recommended):** Open [`https://facebook-messenger-app-production-37cd96c8.up.railway.app/`](https://facebook-messenger-app-production-37cd96c8.up.railway.app/) on your **PC** (sign in as `ali@messenger.demo`) and on your **phone** over Wi-Fi or mobile data (sign in as `sara@messenger.demo`).
2. Send messages, live **voice notes** (HTTPS mic recorder), reactions, replies, forwarded messages, avatars, and theme changes — everything updates instantaneously and persists permanently in Neon PostgreSQL.
3. Open [`/api/docs`](https://facebook-messenger-app-production-37cd96c8.up.railway.app/api/docs) to showcase the interactive Swagger OpenAPI 3.0.3 API specification.
4. *(Local fallback)* Run `npm run dev` and open `http://localhost:5173` in a normal window (**Ali**) and an Incognito window (**Sara**).

---

## Quality & Verification Commands

```bash
npm run typecheck   # Strict TypeScript check across shared, backend & frontend
npm run lint        # ESLint check (explicit `any` forbidden)
npm run test        # Vitest backend (6 files / 23 tests) + frontend RTL (5 files / 8 tests)
npm run build       # Production build for shared, backend & frontend
```
