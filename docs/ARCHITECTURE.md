# System Architecture
## Facebook Messenger — Production Release

**Live Production URL:** [`https://facebook-messenger-app-production-37cd96c8.up.railway.app/`](https://facebook-messenger-app-production-37cd96c8.up.railway.app/)

---

## 1. High-Level Layered Architecture

```mermaid
flowchart LR
  subgraph Client["React 19 + TypeScript Client (Desktop & Mobile)"]
    UI["Messenger UI Components (Responsive Shell)"]
    Store["Zustand Stores (Auth / Chat / UI)"]
    API["REST API Client"]
    SockClient["Socket.IO Client (Auto-Reconnect & Resync)"]
  end

  subgraph Hosting["Railway Docker Container (Unified Single-Port HTTPS :7860)"]
    Routes["Express Routes, Helmet, CORS & Static SPA"]
    Docs["Swagger UI (/api/docs & /api/docs.json)"]
    SockGW["Socket.IO Gateway & Auth Handshake"]
    Ctrl["Controllers / Socket Handlers"]
    Val["Zod Validators"]
    Svc["Services (Business Logic + Constructor DI)"]
    Repo["Repositories (Prisma Adapters + IFileRepository)"]
    Emit["RealtimeEmitter Port"]
  end

  DB[("SQLite (Dev/Test) / Neon PostgreSQL (Prod)")]
  Media[("StoredFile Table (Binary Media + HTTP 206 Range)")]

  UI --> Store
  Store --> API
  Store --> SockClient
  API -->|"HTTPS /api/*"| Routes
  Routes --> Docs
  SockClient <-->|"WSS WebSocket"| SockGW
  Routes --> Val --> Ctrl
  SockGW --> Val --> Ctrl
  Ctrl --> Svc
  Svc --> Repo --> DB
  Repo --> Media
  Svc --> Emit --> SockGW
```

---

## 2. Real-Time Messaging Sequence

```mermaid
sequenceDiagram
  participant A as Sender Client
  participant S as Socket.IO Server
  participant M as MessageService
  participant R as MessageRepository
  participant DB as Database (SQLite / PostgreSQL)
  participant B as Recipient Client

  A->>S: message:send (JWT-authenticated socket)
  S->>S: Validate payload with Zod
  S->>M: sendMessage(userId, dto)
  M->>R: Verify membership & block status
  R->>DB: Insert Message & Attachments
  DB-->>R: Persisted MessageDTO
  R-->>M: MessageDTO
  M-->>S: MessageDTO
  S-->>A: ACK + message:new (room conv:id)
  S-->>B: message:new (room conv:id)
  B->>S: receipt:seen (conversationId)
  S->>M: markConversationSeen(userId, conversationId)
  M->>R: Upsert MessageReceipt (SEEN)
  S-->>A: receipt:update (SEEN)
```

---

## 3. Normalized Database Entity-Relationship Diagram

Matches [`backend/prisma/schema.postgres.prisma`](../backend/prisma/schema.postgres.prisma) (and SQLite equivalent `schema.prisma`):

```mermaid
erDiagram
  User ||--o{ RefreshToken : has
  User ||--o{ Participant : joins
  User ||--o{ Message : sends
  User ||--o{ Reaction : reacts
  User ||--o{ MessageReceipt : acknowledges
  User ||--o{ BlockedUser : blocks
  Conversation ||--o{ Participant : contains
  Conversation ||--o{ Message : holds
  Message ||--o{ Message : replyTo
  Message ||--o{ Attachment : includes
  Message ||--o{ Reaction : receives
  Message ||--o{ MessageReceipt : tracks

  User {
    string id PK
    string email UK
    string username UK
    string passwordHash
    string displayName
    string avatarUrl
    string bio
    boolean showActiveStatus
    boolean isOnline
    datetime lastSeenAt
  }
  RefreshToken {
    string id PK
    string tokenHash UK
    string userId FK
    datetime expiresAt
    datetime revokedAt
    datetime createdAt
  }
  Conversation {
    string id PK
    string type
    string name
    string avatarUrl
    string themeId
    string quickEmoji
    datetime lastMessageAt
  }
  Participant {
    string id PK
    string conversationId FK
    string userId FK
    string role
    string nickname
    boolean isMuted
    boolean isArchived
    boolean isPinned
    datetime lastReadAt
  }
  Message {
    string id PK
    string conversationId FK
    string senderId FK
    string type
    string content
    string replyToId FK
    boolean isEdited
    boolean isForwarded
    boolean deletedForAll
    string deletedForUserIds
    datetime createdAt
  }
  Attachment {
    string id PK
    string messageId FK
    string url
    string fileName
    string mimeType
    int sizeBytes
  }
  Reaction {
    string id PK
    string messageId FK
    string userId FK
    string emoji
  }
  MessageReceipt {
    string id PK
    string messageId FK
    string userId FK
    string status
  }
  BlockedUser {
    string id PK
    string blockerId FK
    string blockedId FK
  }
  StoredFile {
    string id PK
    string filename UK
    string mimeType
    int sizeBytes
    bytes data
    datetime createdAt
  }
```

---

## 4. Design Patterns Applied

| Pattern | Where Applied | Purpose |
|---|---|---|
| **Repository Pattern** | `backend/src/repositories/` | Decouples business logic from Prisma queries via explicit interfaces (`IUserRepository`, `IConversationRepository`, `IMessageRepository`, `IBlockRepository`, `IRefreshTokenRepository`, `IFileRepository` / `PrismaFileRepository`). |
| **Dependency Injection** | `backend/src/services/` & `backend/src/app.ts` | Services accept repository interfaces through their constructors, enabling isolated unit testing with mock repositories. |
| **Composition Root / Factory** | `createApp()` in `backend/src/app.ts` | Wires concrete repositories, services, middleware, and controllers in one place for production serving, unified single-port mode, and integration tests. |
| **Middleware Chain** | `backend/src/middleware/` | Composable Helmet, CORS, rate limit, auth, Zod validation, Multer memory upload, and centralized error handling pipelines. |
| **Event Handler Registry** | `backend/src/socket/handlers/` | Separates Socket.IO events by domain (`presence`, `conversation`, `message`). |
| **Observer / Pub-Sub** | Socket.IO rooms (`user:<id>`, `conv:<id>`) & Zustand stores | Pushes real-time state updates cleanly to subscribed clients and UI components. |
| **Shared Contract DTOs & OpenAPI** | `shared/src/` & `backend/src/docs/openapi.ts` | Single source of truth for REST payloads, themes, and typed Socket.IO events, plus live OpenAPI 3.0.3 / Swagger UI documentation (`/api/docs`). |
