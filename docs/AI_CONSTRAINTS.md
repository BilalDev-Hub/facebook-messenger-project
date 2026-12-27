# AI Software Engineering Constraints
## Software Construction & Development Project Rules

Every prompt and code generation step in this repository MUST comply with the following constraints:

1. **Clean Layered Architecture (Separation of Concerns)**
   - Backend flow is strictly: `routes` → `controllers` → `services` → `repositories` → `Prisma`.
   - Controllers and Socket.IO handlers MUST NOT import or call Prisma directly.
   - Frontend React components MUST NOT contain raw HTTP fetch calls or business logic; use `src/api/` and Zustand stores (`src/store/`).

2. **SOLID Principles & Design Patterns**
   - **Single Responsibility:** Each file/module owns one cohesive concern (auth, users, conversations, messages, presence, uploads).
   - **Dependency Inversion:** Services depend on repository interfaces (`IUserRepository`, `IConversationRepository`, `IMessageRepository`, `IBlockRepository`, `IRefreshTokenRepository`, `IFileRepository`), injected via constructors.
   - **DRY & Shared Contracts:** Common DTOs, themes, and Socket.IO event signatures live in `shared/` and are reused by both `backend/` and `frontend/`.

3. **Strict Type Safety**
   - TypeScript `strict: true`, `noUnusedLocals: true`, `noImplicitReturns: true` across all packages.
   - Explicit `any` is banned via ESLint (`@typescript-eslint/no-explicit-any: "error"`).

4. **Defensive Programming & Validation**
   - Every REST request (`body`, `query`, `params`) and every Socket.IO event payload is validated at the boundary with **Zod**.
   - Express async route handlers are wrapped with `asyncHandler` so all rejected promises flow to the centralized `error.middleware.ts`.
   - Custom domain errors extend `AppError` with explicit HTTP status codes and safe client messages.

5. **Security by Design**
   - Password hashing uses `bcryptjs` with salt rounds ≥ 10.
   - Refresh tokens are cryptographically random, stored only as SHA-256 hashes, rotated on use, and delivered via `HttpOnly` cookies with environment-aware `SameSite` (`Lax` in local dev, `None; Secure` behind HTTPS reverse proxies with `trust proxy` enabled).
   - Both REST routes and Socket.IO handshakes verify JWT access tokens.
   - File uploads enforce MIME allowlist, 10 MB size cap, randomized server-side filenames, and database-backed binary storage (`StoredFile` via `multer.memoryStorage()` / `PrismaFileRepository`) — preventing path traversal and ephemeral disk loss.
   - Security headers (`helmet`), CORS origin restriction, and rate limiting are enabled.
   - Database access uses Prisma parameterized queries (prevents SQL injection).

6. **Automated Testing & Quality Gates**
   - Unit tests mock repository interfaces to verify service logic in isolation.
   - Integration tests run against an isolated SQLite test database (`test.db`) using Supertest (including Swagger/OpenAPI `/api/docs` & HTTP `206` Range media checks) and real `socket.io-client` connections.
   - Frontend component tests run with **Vitest + React Testing Library** covering auth, message bubbles, composer/voice fallback, forwarding, and invite links.
   - Before committing a phase: `typecheck`, `lint`, `test`, and `build` must succeed with zero errors.

7. **Documentation & Prompt Traceability**
   - Every major generation phase is logged in `docs/PROMPT_LOG.md` with the prompt objective, enforced constraints, generated artifacts, and verification results.
