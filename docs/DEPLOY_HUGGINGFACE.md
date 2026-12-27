# Deploy Free with NO Credit Card — Hugging Face Spaces (Docker) + Neon PostgreSQL

This deployment is **100% free with zero credit card required** and gives you:
- **Free 2 vCPU / 16 GB RAM** container (much faster than Render Free!)
- **Automatic HTTPS** (`https://<your-username>-<space-name>.hf.space`)
- **Full Socket.IO WebSockets** + **Live mobile voice notes** (in-app mic works over HTTPS!)
- **Permanent storage** in your **Neon PostgreSQL** database (messages, users, avatars, files & voice notes survive every restart/redeploy!)

---

## Step 1 — Push Latest Code to GitHub
In PowerShell inside `c:\Users\user\Desktop\Facebook Messenger`:
```powershell
git push origin main
```

---

## Step 2 — Create a Free Docker Space on Hugging Face
1. Go to **https://huggingface.co** and create a free account (no card needed).
2. Click your profile icon → **New Space**.
3. Fill in:
   - **Space name:** e.g. `facebook-messenger`
   - **License:** `MIT` (optional)
   - **Select the Space SDK:** **`Docker`** (choose **Blank** template)
   - **Space hardware:** **`CPU basic · 2 vCPU · 16 GB · FREE`**
   - **Visibility:** `Public` *(recommended so anyone can open the URL, or `Private` for personal testing)*
4. Click **Create Space**.

---

## Step 3 — Add Your Neon Database & Secrets in Space Settings
Inside your new Space, click **Settings** → **Variables and secrets** → **New secret** and add these 3 secrets:

1. `DATABASE_URL` = *(paste your Neon `postgresql://...` connection string)*
2. `JWT_ACCESS_SECRET` = *(any random 32+ character string)*
3. `JWT_REFRESH_SECRET` = *(a different random 32+ character string)*

*(Everything else — `PORT=7860`, `HOST=0.0.0.0`, `SERVE_FRONTEND=true`, `DB_PROVIDER=postgresql`, `CLIENT_URL=*` — is already set in `Dockerfile`!)*

---

## Step 4 — Push Your Repo to Hugging Face Spaces
Get a free **Write** Access Token from **https://huggingface.co/settings/tokens** (`New token` → **Write**).

Then run in PowerShell inside `c:\Users\user\Desktop\Facebook Messenger`:
```powershell
git remote add hf https://huggingface.co/spaces/<your-hf-username>/facebook-messenger
git push hf main
```
*(When prompted for username enter your HF username; for password paste your `hf_...` Write token.)*

Wait ~3–5 minutes for the Docker build to finish and show **Running**!

---

## Your Live URLs
- **Direct full-screen URL (best for PC & mobile!):** `https://<your-hf-username>-facebook-messenger.hf.space`
- **Swagger API docs:** `https://<your-hf-username>-facebook-messenger.hf.space/api/docs`

On first start, `scripts/render-start.mjs` automatically creates your PostgreSQL tables and seeds the 4 sample accounts (`ali@messenger.demo`, `sara@messenger.demo`, `omar@messenger.demo`, `zara@messenger.demo` — password `Password123!`). On future restarts, existing users and messages are preserved untouched!
