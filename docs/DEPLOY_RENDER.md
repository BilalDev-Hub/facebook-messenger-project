# Deploy on Render (Free Tier + Permanent PostgreSQL Storage)

This deployment setup gives you:
- **One public HTTPS URL** (React frontend + REST API + Swagger `/api/docs` + Socket.IO WebSockets).
- **Live mobile voice notes** (because Render provides automatic HTTPS, so Android Chrome & iOS Safari unlock the in-app microphone).
- **Permanent storage across restarts/redeploys** — all users, chats, messages, reactions, receipts, **profile/group avatars**, **images/files**, and **voice notes** are stored inside **PostgreSQL** (`StoredFile` table), never wiped by ephemeral disk restarts!

---

## Step 1 — Create a Free PostgreSQL Database (2 minutes)
Pick either **Neon** (recommended, never expires on free tier) or **Supabase**:
1. Go to [https://neon.tech](https://neon.tech) and sign in with GitHub.
2. Create a free project (e.g., `facebook-messenger`).
3. Copy the **Connection String (`DATABASE_URL`)** — it starts with `postgresql://...`.

*(Note: Keep `?sslmode=require` at the end if Neon provides it.)*

---

## Step 2 — Push This Project to GitHub
Create a new empty repository on GitHub, then run in PowerShell inside `c:\Users\user\Desktop\Facebook Messenger`:
```powershell
git remote add origin https://github.com/<your-username>/<your-repo>.git
git branch -M main
git push -u origin main
```

---

## Step 3 — Deploy on Render Using `render.yaml`
1. Go to [https://render.com](https://render.com) and sign in with GitHub.
2. Click **New +** → **Blueprint** → select your GitHub repository.
3. Render automatically reads `render.yaml` and creates `facebook-messenger-app`.
4. When prompted for **`DATABASE_URL`**, paste your PostgreSQL connection string from Step 1.
5. Click **Apply** and wait ~2–3 minutes for the build.

Once it turns **Live**:
- Open your **`https://facebook-messenger-app.onrender.com`** link on both PC and phone (any Wi-Fi or 4G/5G network)!
- Open **`https://facebook-messenger-app.onrender.com/api/docs`** for interactive Swagger API docs.
- On first startup, `scripts/render-start.mjs` automatically creates the PostgreSQL tables and seeds the 4 sample accounts (`ali@messenger.demo`, `sara@messenger.demo`, `omar@messenger.demo`, `zara@messenger.demo` — password `Password123!`). On every later restart/redeploy, it **skips seeding** if any user already exists so your data is never overwritten.

> **Free-tier note:** Render's free web service sleeps after 15 minutes of inactivity and wakes up in ~30–50 seconds on the first visit. All messages, voice notes, and photos remain permanently saved in PostgreSQL.
