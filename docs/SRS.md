# Software Requirements Specification (SRS)
## Facebook Messenger MVP — Software Construction & Development

**Version:** 1.0  
**Scope:** Core MVP (Web Application)

---

## 1. Purpose
This document defines the functional and non-functional requirements for replicating core **Facebook Messenger** capabilities as a full-stack web application using strict Software Construction and Development (SCD) best practices.

---

## 2. Functional Requirements

### FR-1: Authentication & User Profiles
- **FR-1.1:** Users can register with `email`, `username`, `displayName`, and `password`. Passwords are hashed using `bcryptjs`.
- **FR-1.2:** Users can log in with email/username and password to receive a short-lived JWT access token and a rotating refresh token (HTTP-only cookie + token hash stored in DB).
- **FR-1.3:** Sessions persist across reloads via silent refresh token rotation (`/api/auth/refresh`).
- **FR-1.4:** Users can log out, revoking their active refresh token.
- **FR-1.5:** Users can update their profile (`displayName`, `bio`, `avatarUrl`, `showActiveStatus`).
- **FR-1.6:** Users can block/unblock other users and view their blocked users list.

### FR-2: Real-Time 1-on-1 Messaging
- **FR-2.1:** Users can start or retrieve an existing direct (1-on-1) conversation with another user.
- **FR-2.2:** Messages are delivered in real time over WebSockets (Socket.IO) without page refresh.
- **FR-2.3:** Message history is loaded via cursor/page pagination in chronological order.
- **FR-2.4:** Blocking a user prevents new direct messages from being exchanged in that 1-on-1 conversation.

### FR-3: Group Chats
- **FR-3.1:** Users can create group conversations with a name and multiple participants. The creator receives the `ADMIN` role.
- **FR-3.2:** Group admins can rename the group, add new participants, and remove participants.
- **FR-3.3:** Any participant can leave a group chat.
- **FR-3.4:** Group lifecycle events (creation, rename, member added/removed/left) generate `SYSTEM` messages visible to all members.

### FR-4: Rich Messaging Interactions
- **FR-4.1:** Users can reply to a specific message with a quoted preview referencing the original message.
- **FR-4.2:** Users can add, switch, or remove an emoji reaction on any message.
- **FR-4.3:** Senders can edit their own text messages; edited messages display an `(edited)` indicator.
- **FR-4.4:** Users can delete messages **for themselves** (`scope: "me"`) or senders can **unsend for everyone** (`scope: "everyone"`), replacing content with a tombstone indicator.
- **FR-4.5:** Users can send a quick emoji (default 👍) when the composer is empty.

### FR-5: Media & File Uploads
- **FR-5.1:** Users can attach and upload allowed image types (`JPEG`, `PNG`, `GIF`, `WebP`) and documents (`PDF`, `TXT`, `ZIP`, `DOC`, `DOCX`) up to **10 MB**.
- **FR-5.2:** Images render inline with a clickable lightbox preview; files render as downloadable attachment cards.
- **FR-5.3:** Uploaded attachments are listed in the conversation's **Shared Media** drawer.

### FR-6: Search & Chat Customization
- **FR-6.1:** Users can search other users to start chats and filter existing conversations.
- **FR-6.2:** Users can search messages within an active conversation.
- **FR-6.3:** Users can customize per-conversation **theme** (6 Messenger color themes), **quick emoji**, and participant **nicknames**.
- **FR-6.4:** Users can toggle per-user **mute**, **pin**, and **archive** flags for any conversation.
- **FR-6.5:** Users can toggle **Light / Dark mode** globally, persisted in `localStorage`.

### FR-7: Presence, Typing & Read Receipts
- **FR-7.1:** Online/offline presence and `lastSeenAt` update in real time across multiple browser tabs, respecting `showActiveStatus`.
- **FR-7.2:** Typing indicators broadcast live when a user is composing a message.
- **FR-7.3:** Messages track delivery (`DELIVERED`) and read (`SEEN`) receipts per recipient; the latest seen message shows mini recipient avatars.

### FR-8: Post-MVP Enhancements (Batch 1)
- **FR-8.1 (Voice Messages):** Users can record audio notes directly in the chat composer using `MediaRecorder`, upload them securely (`audio/webm`, `audio/ogg`, `audio/mp4`, `audio/mpeg`, `audio/wav` up to 10 MB), and play them inline with a waveform-style progress player.
- **FR-8.2 (Profile & Group Avatar Uploads):** Users can upload/remove their profile avatar and group admins can upload/change group chat photos; updates broadcast live to connected participants.
- **FR-8.3 (Message Forwarding):** Users can forward any non-system, non-unsent message (including text, images, files, and voice notes) to one or more conversations, displaying a `Forwarded` indicator.
- **FR-8.4 (Sound & Desktop Notifications):** Incoming messages in unmuted chats play a Web Audio notification chime (toggleable) and optionally trigger browser desktop notifications (toggleable, permission-aware).

### FR-9: Cross-Network Connectivity & Responsive Messenger Shell
- **FR-9.1 (Network-Agnostic Backend & Unified Single-Port Mode):** The backend binds to `0.0.0.0`, validates origins via a flexible CORS handler supporting configured origins, LAN private IPs, and HTTPS tunnel domains, trusts reverse proxy headers for secure cookies, and optionally serves the built frontend SPA from the same port (`SERVE_FRONTEND=true` / `npm run start:unified`).
- **FR-9.2 (Direct Invite Links & Username Lookup):** Users can look up another user by exact username (`GET /api/users/by-username/:username`) and share personal invite links (`/?chat=<username>`) that automatically open that direct chat after login or registration.
- **FR-9.3 (Resilient Reconnection & Resync):** Socket.IO uses continuous backoff reconnection and resyncs conversations, active users, and active messages upon reconnect or browser `online` events, surfaced via a slim status banner.
- **FR-9.4 (Responsive Mobile & Desktop Navigation):** Desktop uses a slim left navigation rail (`Chats`, `People`, `Archived`, `Invite`, theme toggle, profile) + sidebar + chat pane + docked info drawer; mobile uses `100dvh` full-height layout with a bottom tab bar, safe-area insets, tap-to-reveal message actions, smart scroll-to-bottom button, and a slide-over info drawer.

---

## 3. Non-Functional Requirements

| Category | Requirement |
|---|---|
| **Security** | JWT authentication on both HTTP API and Socket.IO handshake; `bcryptjs` hashing; Helmet security headers; CORS allowlist; rate limiting on auth & upload endpoints; strict MIME/size validation; parameterized queries via Prisma ORM. |
| **Maintainability** | Strict TypeScript (`strict: true`, zero `any`); Clean Layered Architecture (`routes → controllers → services → repositories`); shared DTOs & socket event contracts in `shared/`. |
| **Testability** | Constructor Dependency Injection on all services with repository interfaces, enabling fast unit tests with mocks alongside Supertest integration tests and Socket.IO end-to-end tests against an isolated SQLite test database. |
| **Performance** | Paginated message fetching; indexed foreign keys & composite unique constraints; Vite production bundling; minimal socket payloads broadcast only to scoped rooms. |
| **Usability** | Authentic 3-pane Facebook Messenger layout (Chats sidebar, active chat thread, info drawer), responsive collapse on narrow viewports, accessible contrast in Light & Dark modes. |
