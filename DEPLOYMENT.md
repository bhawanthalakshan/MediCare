# MediCare — Free Public Deployment Guide

## Architecture

| Service | Provider | Plan |
|---------|----------|------|
| Frontend (React + Vite) | Render **Static Site** | Free |
| Backend API (Express.js) | Render **Web Service** | Free |
| Database | MongoDB **Atlas** Free Cluster | Free (512 MB) |
| Doctor image storage | **Cloudinary** Free Plan | Free (25 GB) |

---

## Step 1 — MongoDB Atlas Setup

### 1.1 Create a Free Cluster
1. Log in to [MongoDB Atlas](https://cloud.mongodb.com).
2. **Build a Database** → **M0 Free** tier → choose a region close to your Render backend (e.g. Singapore) → name it `medicare-cluster`.

### 1.2 Create a Database User (Least Privilege)
1. **Database Access** → **Add New Database User**.
2. Auth method: **Password**. Username: `medicare_app`. Generate a strong password and save it.
3. Role: **Read and write to any database** → **Add User**.

### 1.3 Network Access
1. **Network Access** → **Add IP Address** → **Allow Access from Anywhere** (`0.0.0.0/0`).
   > Render free tier has no static egress IPs.

### 1.4 Get the Connection String
1. **Database → Connect → Connect your application** → copy the URI.
2. Final form (replace `<password>` and append database name):
   ```
   mongodb+srv://medicare_app:<password>@medicare-cluster.xxxxx.mongodb.net/medicare?retryWrites=true&w=majority
   ```

---

## Step 2 — Cloudinary Setup
1. Log in to [Cloudinary](https://cloudinary.com).
2. From your **Dashboard** note: **Cloud Name**, **API Key**, **API Secret**.
3. These go into the Render **backend** environment only — never into `VITE_` variables.

---

## Step 3 — Generate a Strong JWT Secret
```powershell
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```
Save the output — this goes into Render's `JWT_SECRET` variable only.

---

## Step 4 — Push Code to GitHub
```bash
git add .
git commit -m "chore: prepare for Render + Atlas + Cloudinary deployment"
git push origin main
```
Verify `.env` is **not tracked**: `git ls-files server/.env` should return nothing.

---

## Step 5 — Deploy Backend on Render

**New + → Web Service → connect your GitHub repo**

| Field | Value |
|-------|-------|
| Name | `medicare-api` |
| Root Directory | `server` |
| Runtime | Node |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Instance Type | Free |
| Health Check Path | `/api/health` |

**Environment Variables to set:**

| Variable | Value |
|----------|-------|
| `NODE_ENV` | `production` |
| `MONGO_URI` | your Atlas connection string |
| `JWT_SECRET` | your generated 128-char hex |
| `JWT_EXPIRES_IN` | `24h` |
| `CLIENT_URL` | *(fill in after frontend deploys)* |
| `CLOUDINARY_CLOUD_NAME` | from Cloudinary Dashboard |
| `CLOUDINARY_API_KEY` | from Cloudinary Dashboard |
| `CLOUDINARY_API_SECRET` | from Cloudinary Dashboard |
| `ALLOW_MEMORY_DB` | `false` |

Click **Create Web Service**. Note the URL: `https://medicare-api.onrender.com`

---

## Step 6 — Deploy Frontend on Render

**New + → Static Site → same repo**

| Field | Value |
|-------|-------|
| Name | `medicare-app` |
| Root Directory | `client` |
| Build Command | `npm install && npm run build` |
| Publish Directory | `dist` |

**Environment Variables:**

| Variable | Value |
|----------|-------|
| `VITE_API_URL` | `https://medicare-api.onrender.com/api` |

Click **Create Static Site**. Note the URL: `https://medicare-app.onrender.com`

---

## Step 7 — Update CORS Origin on Backend

Go back to **medicare-api** → Environment:

| Variable | Value |
|----------|-------|
| `CLIENT_URL` | `https://medicare-app.onrender.com` |

Save → Render redeploys automatically.

---

## Step 8 — Bootstrap the First Administrator (run locally once)

```powershell
cd server
$env:MONGO_URI = "mongodb+srv://medicare_app:<password>@<cluster>.mongodb.net/medicare?retryWrites=true&w=majority"
$env:BOOTSTRAP_ADMIN_EMAIL = "admin@medicare.lk"
$env:BOOTSTRAP_ADMIN_PASSWORD = "YourStrongUniquePasswordHere!"
npm run bootstrap:admin
```

> Password is never printed. Clear your terminal history afterward.

---

## Step 9 — Verification Checklist

- [ ] `https://medicare-api.onrender.com/api/health` returns `{"status":"OK"}`
- [ ] Home page loads with correct fonts and Doctor-First Premium design
- [ ] Doctor listing fetches from API
- [ ] Login with admin account succeeds
- [ ] Role-based dashboards (patient / doctor / admin) work correctly
- [ ] Language switcher works (English / Sinhala / Tamil)
- [ ] Doctor image upload stores to Cloudinary (URL starts with `res.cloudinary.com`)
- [ ] Doctor image replacement removes the old Cloudinary asset

---

## Environment Variable Reference

### Backend (Render Web Service — `server/`)

| Variable | Required | Notes |
|----------|----------|-------|
| `NODE_ENV` | ✅ | `production` |
| `PORT` | Auto | Injected by Render — do NOT set manually |
| `MONGO_URI` | ✅ | Atlas connection string |
| `JWT_SECRET` | ✅ | Min 32 chars, cryptographically random |
| `JWT_EXPIRES_IN` | Optional | Default `24h` |
| `CLIENT_URL` | ✅ | Frontend URL for CORS |
| `CLOUDINARY_CLOUD_NAME` | ✅ | Backend only |
| `CLOUDINARY_API_KEY` | ✅ | Backend only |
| `CLOUDINARY_API_SECRET` | ✅ | Backend only |
| `ALLOW_MEMORY_DB` | Set `false` | Disables in-memory DB fallback |

### Frontend (Render Static Site — `client/`)

| Variable | Required | Notes |
|----------|----------|-------|
| `VITE_API_URL` | ✅ | `https://medicare-api.onrender.com/api` |

> `VITE_` variables are baked into the browser bundle. **Never put secrets here.**

---

## Local Development (Unchanged)

```bash
# Backend
cd server && npm run dev    # http://localhost:5000

# Frontend
cd client && npm run dev    # http://localhost:5173 (Vite proxy → :5000)
```
No `VITE_API_URL` needed locally — the Vite proxy handles `/api` routing.

---

## Free Tier Limitations

| Limitation | Detail |
|-----------|--------|
| Render free Web Service sleeps after 15 min idle | First request ~30s delay. Use [UptimeRobot](https://uptimerobot.com) for free keep-alive. |
| MongoDB Atlas M0 — 512 MB storage | Sufficient for a university demo |
| Cloudinary free — 25 GB storage + 25 GB bandwidth | Sufficient for doctor profile photos |

---

## Security Notes

- The dev `JWT_SECRET` in `server/.env` is blocklisted in `validateEnv.js` — the server refuses to start in production if it is used.
- Rotate the dev JWT secret if it was ever used with real patient data.
- `server/uploads/` is excluded from git. Local dev images do not migrate to Cloudinary — only new uploads after deployment will be stored there.
- All three Cloudinary credentials are validated at startup in production; missing any one causes a hard failure with a descriptive error message.
