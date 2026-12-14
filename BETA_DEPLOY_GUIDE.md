# Free Beta Hosting Setup (Vercel + Render + Neon/Supabase)

This branch (`beta`) is configured to host a **100% free, completely separate beta environment** (untouched by `proctor.campus-notes.in`) with **automatic redeploys on every `git push origin beta`**.

---

## Step 1: Push the `beta` branch to GitHub

```bash
git push -u origin beta
```

---

## Step 2: Create a Free PostgreSQL Database (Neon or Supabase) — 1 min

Pick either one (both are free forever, no credit card):

### Option A: Neon (Recommended — fastest)
1. Go to [https://neon.tech](https://neon.tech) and sign in with GitHub.
2. Create a new project (e.g. `proctor-beta-db`).
3. Copy your connection details from the dashboard:
   - **Host**: e.g. `ep-xxxx.us-east-2.aws.neon.tech`
   - **Database**: `neondb`
   - **Username**: `neondb_owner`
   - **Password**: `...`
4. Build your JDBC `DB_URL`:
   ```text
   jdbc:postgresql://<HOST>/<DATABASE>?sslmode=require
   ```

### Option B: Supabase
1. Go to [https://supabase.com](https://supabase.com) and create a free project (`proctor-beta`).
2. Go to **Project Settings → Database → Connection string → URI (Session Pooler)**.
3. Convert it to JDBC format:
   ```text
   jdbc:postgresql://<POOLER_HOST>:5432/postgres?sslmode=require
   ```

*(Flyway automatically creates all tables on first backend startup!)*

---

## Step 3: Deploy Backend + AI Service on Render (1-Click Blueprint) — 2 min

1. Go to [https://dashboard.render.com](https://dashboard.render.com) and sign in with GitHub.
2. Click **New + → Blueprint**.
3. Select the `AI-based-proctor` repository and set Branch = **`beta`**.
4. Render automatically reads `render.yaml` and creates two free services:
   - `proctor-beta-ai` (Python FastAPI)
   - `proctor-beta-backend` (Java 21 Spring Boot)
5. When prompted for the 3 secret env vars on `proctor-beta-backend`, paste your Neon/Supabase values:
   - `DB_URL`: `jdbc:postgresql://<HOST>/<DATABASE>?sslmode=require`
   - `DB_USERNAME`: your DB username
   - `DB_PASSWORD`: your DB password
6. Click **Apply**. Wait ~3–5 minutes for the first Docker build.
7. Copy the public URL of `proctor-beta-backend` (e.g. `https://proctor-beta-backend.onrender.com`).

> **Note:** If Render appends a suffix to your AI service URL (e.g. `https://proctor-beta-ai-xxxx.onrender.com`), update `AI_SERVICE_URL` in `proctor-beta-backend`'s **Environment** tab to match it.

---

## Step 4: Deploy Frontend on Vercel — 1 min

1. Go to [https://vercel.com/new](https://vercel.com/new) and sign in with GitHub.
2. Import the `AI-based-proctor` repository.
3. Configure:
   - **Root Directory**: `frontend`
   - **Framework Preset**: Vite (auto-detected)
   - **Environment Variables**:
     - `VITE_API_BASE_URL` = `https://proctor-beta-backend.onrender.com` *(no trailing slash)*
4. Under **Settings → Git → Production Branch**, set it to **`beta`** so every push to `beta` updates your main beta URL immediately!
5. Click **Deploy**.

---

## Day-to-Day Workflow (Instant Updates)

Whenever you make a change on `beta`:

```bash
git add .
git commit -m "test: my change"
git push origin beta
```

- **Vercel** rebuilds and updates the beta website in ~25 seconds.
- **Render** automatically rebuilds the backend/AI service whenever `backend/` or `ai-service/` changes.
- `proctor.campus-notes.in` (`main`) stays completely untouched until you merge `beta` → `main`!

> **Free-tier tip:** Render free services sleep after 15 minutes of inactivity and take ~30–50 seconds to wake on the first request.
