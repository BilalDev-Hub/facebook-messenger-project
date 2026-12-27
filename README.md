---
title: Facebook Messenger
emoji: 💬
colorFrom: blue
colorTo: indigo
sdk: docker
app_port: 7860
pinned: false
---

# Facebook Messenger MVP — Software Construction & Development Project

A full-stack **Facebook Messenger** web clone built with strict **Software Construction & Development (SCD)** best practices, clean layered architecture, real-time WebSockets, automated testing, and documented AI engineering constraints.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, TypeScript (strict), Vite, Tailwind CSS v4 (class-based Dark Mode), Zustand, Socket.IO Client, Lucide React |
| **Backend** | Node.js, Express 4, TypeScript (strict), Socket.IO, Prisma ORM v6, SQLite |
| **Shared** | `@messenger/shared` — single source of truth for DTOs, chat themes & typed Socket.IO events |
| **Validation & Security** | Zod, `bcryptjs`, JWT access + rotating HTTP-only refresh tokens, Helmet, CORS, rate limiting, Multer MIME/size guards |
| **Testing & Quality** | Vitest, Supertest, `socket.io-client`, ESLint (zero `any`), Prettier |

---

## MVP Features Implemented

1. **Authentication & Profiles** — Register, login (email or username), logout, silent JWT refresh token rotation, edit profile (`displayName`, `bio`, `showActiveStatus`), block/unblock users.
2. **Real-Time 1-on-1 & Group Messaging** — Instant WebSocket messaging via Socket.IO, paginated message history, group creation with admin roles, rename group, add/remove members, leave group, system event messages.
3. **Rich Message Interactions** — Quoted replies, emoji reactions (`❤️ 😂 😮 😢 😠 👍`), edit own text messages, delete for me / unsend for everyone, quick emoji button (default 👍), full emoji picker popover.
4. **Media & File Sharing** — Upload images (`JPEG/PNG/GIF/WebP`) & files (`PDF/TXT/ZIP/DOC/DOCX`) up to **10 MB**, inline image previews with clickable lightbox, downloadable file cards, Shared Media gallery in the Info Drawer.
5. **Presence, Typing & Read Receipts** — Live online/offline presence (multi-tab aware), live typing indicators, Sent (`✓`), Delivered (`✓✓`), and Seen mini recipient avatars.
6. **Search & Customization** — Search people to start chats, filter conversations, search messages inside a conversation, Inbox / Archived tabs, mute/pin/archive, 6 Messenger color themes, custom quick emoji, custom nicknames, and global Light / Dark mode.
7. **Voice Messages (Audio Notes)** — Record directly from the composer with live timer, upload securely, and play inline with a clickable waveform-style progress bar.
8. **Profile & Group Avatar Uploads** — Upload custom profile photos and admin-managed group avatars, synced in real time to all connected participants.
9. **Message Forwarding & Notifications** — Forward text, photos, files, or voice notes to multiple chats with a `Forwarded` badge; Web Audio notification chime & optional browser desktop notifications that respect per-chat Mute.
10. **Cross-Network Messaging & Invite Links** — Network-agnostic backend (`0.0.0.0`), flexible CORS for LAN/HTTPS tunnels, unified single-port serving (`npm run start:unified`), exact `@username` lookup, shareable invite links (`/?chat=<username>`), and automatic Socket.IO reconnection + resync with status banner.
11. **Responsive Mobile & Desktop Shell** — Authentic Messenger desktop left rail (`Chats`, `People`, `Archived`, `Invite`, theme toggle, profile) and mobile bottom tab bar, `100dvh` safe-area layout, slide-over info drawer on tablets/phones, smart scroll-to-bottom button, and tap-to-reveal message actions on touch devices.

---

## Project Structure

```
Facebook Messenger/
├── docs/
│   ├── SRS.md              # Functional & Non-Functional Requirements
│   ├── ARCHITECTURE.md     # Layered Architecture, Socket flow & ER Diagrams (Mermaid)
│   ├── AI_CONSTRAINTS.md   # Engineering rules restricting AI to best practices
│   └── PROMPT_LOG.md       # Prompt engineering report (Submission #2)
├── shared/                 # Shared TypeScript DTOs, themes & Socket.IO contracts
├── backend/                # Clean layered backend (routes -> controllers -> services -> repositories)
│   ├── prisma/             # SQLite schema, migrations & idempotent seed script
│   ├── src/                # App factory, middleware, DI services, Prisma repos, Socket.IO gateway
│   └── tests/              # Unit (mocked repos), API integration (Supertest) & Socket.IO tests
└── frontend/               # Authentic 3-pane Facebook Messenger React UI
```

---

## Quick Start

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Migrate & Seed Database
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
Serves the built frontend, REST API, uploaded media (DB-backed with HTTP Range support), and Socket.IO WebSockets together on one port (`http://localhost:4000` and your LAN IPv4 address printed in the terminal).

### 5. Deploy Permanently on Render (Free Tier + PostgreSQL)
See [docs/DEPLOY_RENDER.md](docs/DEPLOY_RENDER.md) for the 3-step blueprint guide using `render.yaml`. All messages, users, avatars, attachments, and voice notes persist permanently across restarts in PostgreSQL.

---

## Demo Accounts (Password: `Password123!`)

| Name | Email | Username |
|---|---|---|
| Ali Khan | `ali@messenger.demo` | `ali_khan` |
| Sara Ahmed | `sara@messenger.demo` | `sara_ahmed` |
| Omar Raza | `omar@messenger.demo` | `omar_raza` |
| Zara Malik | `zara@messenger.demo` | `zara_malik` |

### 2-Window Live Lab Demo Tip
1. Open `http://localhost:5173` in a normal browser window and sign in as **Ali Khan** (`ali@messenger.demo`).
2. Open `http://localhost:5173` in an **Incognito / Private** window and sign in as **Sara Ahmed** (`sara@messenger.demo`).
3. Send messages, watch live **Active Now** green dots, **typing indicators**, **reactions**, **replies**, **edits/unsends**, **theme changes**, and **mini seen avatars** update instantaneously across both windows!

---

## Quality & Verification Commands

```bash
npm run typecheck   # Strict TypeScript check across shared, backend & frontend
npm run lint        # ESLint check (explicit `any` forbidden)
npm run test        # Vitest unit, API, Swagger & Socket.IO tests (backend) + React component tests (frontend)
npm run build       # Production build for shared, backend & frontend
```
