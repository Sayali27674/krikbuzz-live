# Krikbuzz Live - Production Deployment Guide

**Version:** 1.0
**Status:** Ready for Deployment
**Target Platforms:** Neon (Database), Render (Backend), Vercel (Frontend)

---

## Overview

This guide covers deploying Krikbuzz Live to production in the following order:

1. **Neon** – PostgreSQL database
2. **Render** – Node.js backend
3. **Vercel** – React frontend
4. **Integration testing**

**Estimated time:** 1-2 hours
**Skills required:** Basic terminal, GitHub account, cloud platform dashboards

---

## Prerequisites

Before starting, ensure you have:

- GitHub account (repository already set up)
- Neon account (or create during deployment)
- Render account (or create during deployment)
- Vercel account (or create during deployment)
- Ability to generate secure random strings for JWT_SECRET
- PowerShell or terminal access for verification commands

---

## Stage 1: Neon Database Setup

### Step 1.1: Create Neon Project

1. Go to [https://console.neon.tech](https://console.neon.tech)
2. Sign up or log in
3. Click **"Create a new project"**
4. Configure:
   - **Project name:** `krikbuzz-live`
   - **Database name:** `krikbuzz_live`
   - **Region:** Choose closest to your users (e.g., US-East, EU)
   - **PostgreSQL version:** 16 (default)
5. Click **"Create project"**

**Result:** Neon creates a PostgreSQL database and shows connection URLs.

### Step 1.2: Get Connection URLs

After project creation, Neon displays a connection URL. You need **two** URLs:

1. **Pooled connection** – For application queries
2. **Direct connection** – For migrations

**To get both:**

1. In Neon dashboard, go to **Connection Strings**
2. Copy the default connection string (pooled):
   ```
   postgresql://[user]:[password]@[host]/[database]?sslmode=require
   ```
3. Click on **Connection pooling** dropdown
4. Select **PgBouncer** if not already selected
5. Copy this URL as `DATABASE_URL`

6. For direct connection:
   - Modify the pooled URL by removing the query parameters and pool settings
   - Or get it from Neon's connection details:
   ```
   postgresql://[user]:[password]@[host]/[database]
   ```
7. Add `?sslmode=require` to the end
8. This becomes `DIRECT_URL`

**Example URLs (replace placeholders):**

```
DATABASE_URL=postgresql://user:password@ep-silent-cloud-123456.us-east-1.aws.neon.tech/krikbuzz_live?sslmode=require
DIRECT_URL=postgresql://user:password@ep-silent-cloud-123456.us-east-1.aws.neon.tech/krikbuzz_live?sslmode=require
```

### Step 1.3: Verify Database Connection

Before proceeding, verify the connection works:

```powershell
# Install psql if needed (or use any PostgreSQL client)
# On Windows: https://www.postgresql.org/download/windows/

# Test connection (replace with your actual URL)
psql "postgresql://[user]:[password]@[host]/krikbuzz_live?sslmode=require"

# If connected, you'll see:
# krikbuzz_live=>

# Exit with \q
\q
```

**If connection fails:**
- Check that the password is URL-encoded (e.g., `@` becomes `%40`)
- Verify network access is allowed (Neon allows all by default)
- Confirm database name matches your project

### Step 1.4: Run Prisma Migrations

Migrations create the database schema. Run them locally first to verify:

```powershell
cd d:\Projects\Krikbuzz-Live\backend

# Set environment variables temporarily
$env:DATABASE_URL = "postgresql://[user]:[password]@[host]/krikbuzz_live?sslmode=require"
$env:DIRECT_URL = "postgresql://[user]:[password]@[host]/krikbuzz_live?sslmode=require"

# Generate Prisma Client
npx prisma generate

# Run migrations
npx prisma migrate deploy

# If successful, you'll see:
# "0 migrations have been applied."  (meaning DB is already up to date)
# or
# "Applied X migrations" (if new migrations exist)
```

**If migrations fail:**
- Check database URLs are correct
- Verify sslmode=require is included
- Check Neon project is not in a sleep state
- Review Prisma error message carefully

### Step 1.5: Verify Schema Created

```powershell
# Check tables exist
psql "postgresql://[user]:[password]@[host]/krikbuzz_live?sslmode=require" -c "\dt"

# Should show:
# public | Ball
# public | ChatMessage
# public | Commentary
# public | Innings
# public | Match
# public | Prediction
# public | User
# public | PushSubscription
# public | NotificationPreferences
```

**Result:** Database is ready for production use.

---

## Stage 2: Render Backend Deployment

### Step 2.1: Connect GitHub to Render

1. Go to [https://render.com](https://render.com)
2. Sign up or log in
3. Click **"GitHub"** to connect your repository
4. Authorize Render to access your GitHub account
5. Grant access to `krikbuzz-live` repository

### Step 2.2: Create Web Service

1. In Render dashboard, click **"New +"**
2. Select **"Web Service"**
3. Find your `krikbuzz-live` repository
4. Click **"Connect"**

### Step 2.3: Configure Deployment Settings

**Service name:**
```
krikbuzz-api
```

**Environment:** Select `Node`

**Region:** Choose closest to your database region (e.g., US-East, EU)

**Branch:** `main` (or your production branch)

**Root directory:**
```
backend
```

**Build command:**
```
npm install
```

Render automatically runs this. If you have a custom build step, it goes here.

**Start command:**
```
npm start
```

This tells Render how to start your server.

### Step 2.4: Configure Environment Variables

Scroll to **Environment Variables** section.

Add all required variables:

| Key | Value | Notes |
|-----|-------|-------|
| `NODE_ENV` | `production` | Required for security |
| `DATABASE_URL` | `postgresql://user:pass@neon.host/db?sslmode=require` | From Neon pooled |
| `DIRECT_URL` | `postgresql://user:pass@neon.host/db?sslmode=require` | From Neon direct |
| `JWT_SECRET` | Generate a strong random 32+ char string | Must be unique, strong |
| `CLIENT_URL` | Leave empty for now | Will update after Vercel deployment |
| `PORT` | Leave empty | Render provides this automatically |
| `GROQ_API_KEY` | (Optional) Your Groq API key | Optional - AI features work without |
| `VAPID_PUBLIC_KEY` | (Optional) From web-push keygen | Optional - push notifications |
| `VAPID_PRIVATE_KEY` | (Optional) From web-push keygen | Optional - push notifications |

**Generate JWT_SECRET:**

```powershell
# Use Python to generate random string
python -c "import secrets; print(secrets.token_urlsafe(32))"

# Or use OpenSSL
openssl rand -hex 32

# Or use Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the output into `JWT_SECRET`.

### Step 2.5: Deploy Backend

Click **"Create Web Service"**

Render will:
1. Clone your repository
2. Install dependencies (`npm install`)
3. Run migrations automatically (if configured)
4. Start the server

**Expected output in logs:**
```
✓ Database connected
✓ Server running on ...
✓ WebSocket available at ws://...
✓ Environment: production
```

**If deployment fails:**
- Check build logs in Render dashboard
- Verify environment variables are set correctly
- Ensure database connection is working
- Look for JWT_SECRET validation errors

### Step 2.6: Get Backend URL

Once deployed successfully:

1. In Render dashboard, find your web service `krikbuzz-api`
2. Copy the URL shown (e.g., `https://krikbuzz-api.onrender.com`)
3. Save this URL – you'll need it for Vercel

### Step 2.7: Verify Backend Health

Test the health endpoint:

```powershell
# Replace URL with your Render URL
$backendUrl = "https://krikbuzz-api.onrender.com"

# Test health endpoint
Invoke-WebRequest "$backendUrl/api/health" | Select-Object StatusCode, Content

# Expected: 200 OK with { success: true, ... }

# Test ready endpoint (database connectivity)
Invoke-WebRequest "$backendUrl/api/ready" | Select-Object StatusCode, Content

# Expected: 200 OK with { success: true, database: "connected", ... }
```

---

## Stage 3: Vercel Frontend Deployment

### Step 3.1: Connect GitHub to Vercel

1. Go to [https://vercel.com](https://vercel.com)
2. Sign up or log in
3. Click **"Import Project"**
4. Paste your GitHub repository URL or select from connected repos
5. Select `krikbuzz-live` repository
6. Click **"Import"**

### Step 3.2: Configure Deployment Settings

**Root directory:**
```
frontend
```

**Framework preset:**
```
Vite
```

**Build command:**
```
npm run build
```

Vercel should auto-detect this, but confirm it's set.

**Output directory:**
```
dist
```

**Node version:**
```
18.x (or latest LTS)
```

### Step 3.3: Configure Environment Variables

In **Environment Variables** section, add:

| Key | Value | Notes |
|-----|-------|-------|
| `VITE_API_BASE_URL` | `https://krikbuzz-api.onrender.com/api` | Use your Render URL from Stage 2 |

**Important:** The variable name must start with `VITE_` to be exposed to the frontend.

### Step 3.4: Deploy Frontend

Click **"Deploy"**

Vercel will:
1. Clone your repository
2. Build the frontend (`npm run build`)
3. Generate service worker
4. Deploy to CDN

**Expected output:**
```
✓ Created 234 files in .next
✓ Deployment complete
✓ Ready at: https://krikbuzz.vercel.app (or your custom domain)
```

### Step 3.5: Get Frontend URL

Once deployed:

1. Vercel shows your deployment URL (e.g., `https://krikbuzz.vercel.app`)
2. Copy this URL
3. This is your production frontend URL

### Step 3.6: Verify Frontend Loads

Test the frontend:

```powershell
# Replace with your Vercel URL
$frontendUrl = "https://krikbuzz.vercel.app"

Invoke-WebRequest $frontendUrl | Select-Object StatusCode

# Expected: 200 OK
```

Open the URL in your browser and verify:
- Page loads without errors
- No 404 errors
- Navbar displays correctly

---

## Stage 4: Update Backend CORS

Now that you have the frontend URL, update backend CORS:

### Step 4.1: Update CLIENT_URL Environment Variable

1. Go to Render dashboard
2. Find `krikbuzz-api` service
3. Click **"Environment"**
4. Find `CLIENT_URL`
5. Update value to: `https://krikbuzz.vercel.app` (your Vercel URL)
6. Click **"Save"**

Render automatically redeploys with the new environment variable.

### Step 4.2: Verify CORS Works

```powershell
$backendUrl = "https://krikbuzz-api.onrender.com"
$frontendUrl = "https://krikbuzz.vercel.app"

# Make request from frontend origin
$headers = @{
    "Origin" = $frontendUrl
}

Invoke-WebRequest "$backendUrl/api/health" -Headers $headers | Select-Object StatusCode

# If CORS is working, you'll get 200 OK
# If CORS fails, you'll get a CORS error or empty headers
```

---

## Stage 5: Integration Testing

### Test 5.1: Frontend Loads Correctly

```powershell
$frontendUrl = "https://krikbuzz.vercel.app"

# Open in browser and verify:
# - Page loads without errors
# - Navbar visible
# - No console errors (open DevTools F12)
# - Responsive on mobile
```

### Test 5.2: API Requests Work

```powershell
$backendUrl = "https://krikbuzz-api.onrender.com"

# Test health
Invoke-WebRequest "$backendUrl/api/health" | ConvertFrom-Json | Format-Table

# Test signup (if authentication is public)
$signup = @{
    email = "test@krikbuzz.local"
    password = "testpassword123"
    name = "Test User"
} | ConvertTo-Json

Invoke-WebRequest "$backendUrl/api/auth/signup" `
    -Method POST `
    -ContentType "application/json" `
    -Body $signup | ConvertFrom-Json
```

### Test 5.3: WebSocket Connection

Open your browser DevTools (F12) on the frontend and check:

```javascript
// In browser console
// You should see WebSocket connection messages

// Look for:
// "WebSocket connected"
// "Receiving live updates"
// No errors in console

// If WebSocket fails, you'll see "Failed to connect" in console
```

### Test 5.4: Live Simulator

```powershell
$backendUrl = "https://krikbuzz-api.onrender.com"

# Get demo match deliveries
Invoke-WebRequest "$backendUrl/api/matches/demo/balls" | ConvertFrom-Json | Select-Object -First 5
```

Verify balls are being generated continuously.

### Test 5.5: Chat Functionality

```powershell
$backendUrl = "https://krikbuzz-api.onrender.com"

# Get chat history (requires auth in production)
Invoke-WebRequest "$backendUrl/api/matches/demo/chat/history" | ConvertFrom-Json
```

### Test 5.6: Prediction System

```powershell
$backendUrl = "https://krikbuzz-api.onrender.com"

# Get leaderboard
Invoke-WebRequest "$backendUrl/api/leaderboard/matches/demo" | ConvertFrom-Json | Select-Object -First 5
```

---

## Stage 6: Optional - Custom Domain

If you have a custom domain:

### Vercel Custom Domain

1. In Vercel dashboard, go to **Settings** → **Domains**
2. Add your domain
3. Follow DNS configuration instructions
4. Wait for DNS propagation

### Render Custom Domain

1. In Render dashboard, go to **Settings** → **Custom Domain**
2. Add your domain
3. Update DNS records
4. Wait for propagation

---

## Stage 7: Post-Deployment Monitoring

### Monitor Backend Logs

```powershell
# In Render dashboard, click "krikbuzz-api"
# Select "Logs" tab
# Watch for:
# - Database connection logs
# - Request logs
# - Error logs
# - WebSocket connection events
```

### Monitor Frontend Performance

1. In Vercel dashboard, check **Analytics**
2. Watch for:
   - Build times
   - Core Web Vitals
   - Error rates
   - Traffic spikes

### Monitor Database Usage

1. In Neon dashboard, check **Monitoring**
2. Watch for:
   - Connection count
   - Query performance
   - Storage usage
   - Query logs

---

## Troubleshooting

### Backend won't start

**Problem:** Render shows startup failure

**Solution:**
1. Check environment variables are set:
   - `DATABASE_URL` is correct
   - `JWT_SECRET` is at least 32 characters
   - `NODE_ENV` is `production`

2. Check database connection:
   ```powershell
   psql "postgresql://[user]:[password]@[host]/krikbuzz_live?sslmode=require"
   ```

3. Check logs in Render dashboard

### Frontend can't reach backend

**Problem:** API calls fail with CORS error or 404

**Solution:**
1. Verify `VITE_API_BASE_URL` is set correctly in Vercel
2. Verify `CLIENT_URL` is set correctly in Render
3. Test CORS manually:
   ```powershell
   curl -H "Origin: https://krikbuzz.vercel.app" \
        https://krikbuzz-api.onrender.com/api/health
   ```

### WebSocket connection fails

**Problem:** Browser console shows WebSocket connection error

**Solution:**
1. Verify WebSocket endpoint is correct (should be `wss://` not `ws://`)
2. Check Render service is running
3. Check browser console for specific error message
4. Verify firewall/ISP allows WebSocket connections

### Database migrations fail

**Problem:** Prisma migrate deploy fails

**Solution:**
1. Verify `DIRECT_URL` is correct (not pooled)
2. Run migrations locally first to debug:
   ```powershell
   npx prisma migrate deploy --skip-generate
   ```
3. Check Neon project is not in sleep mode
4. Verify database user has SUPERUSER role

### Live simulator not generating deliveries

**Problem:** No new balls created in database

**Solution:**
1. Check simulator is enabled in backend
2. Verify database connection is active
3. Check backend logs for errors
4. Test manually:
   ```powershell
   Invoke-WebRequest "https://krikbuzz-api.onrender.com/api/matches/demo/balls" | ConvertFrom-Json
   ```

---

## Rollback Procedure

If production breaks, you can quickly rollback:

### Rollback Backend

1. Go to Render dashboard
2. Find `krikbuzz-api` service
3. Click **"Deployments"**
4. Find previous successful deployment
5. Click **"Redeploy"**

### Rollback Frontend

1. Go to Vercel dashboard
2. Find your project
3. Click **"Deployments"**
4. Find previous successful deployment
5. Click **"...⋮"** → **"Redeploy"**

---

## Maintenance

### Weekly Checks

- Monitor backend logs for errors
- Check database connection health
- Review error tracking / APM logs

### Monthly Tasks

- Update dependencies
- Review security updates
- Analyze performance metrics
- Check storage usage

### Quarterly Reviews

- Performance optimization
- Scaling needs assessment
- Cost optimization
- Feature rollout planning

---

## Support & Documentation

- **Neon docs:** https://neon.tech/docs/
- **Render docs:** https://render.com/docs
- **Vercel docs:** https://vercel.com/docs
- **Prisma docs:** https://www.prisma.io/docs/
- **Express docs:** https://expressjs.com/

---

## Final Checklist

- [ ] Neon database created and verified
- [ ] Prisma migrations applied successfully
- [ ] Render backend deployed and healthy
- [ ] Backend health endpoint responds
- [ ] Vercel frontend deployed and loads
- [ ] Frontend environment variables set
- [ ] CORS configured and tested
- [ ] WebSocket connection verified
- [ ] Live simulator generating deliveries
- [ ] API requests working
- [ ] Chat/predictions functioning
- [ ] No console errors on frontend
- [ ] Responsive design verified
- [ ] Logs monitored for errors
- [ ] Documentation updated

---

**Deployment Guide Complete**

**Git operations performed: NONE**

---

**Next:** Monitor production deployment for 24 hours before considering stable.
