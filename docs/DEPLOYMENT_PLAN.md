# Krikbuzz Live – Deployment Plan

Complete production deployment strategy for Krikbuzz Live.

---

## Overview

Krikbuzz Live uses a **three-service deployment model**:

1. **Frontend** – Vercel (React + Vite)
2. **Backend** – Render (Node.js + Express)
3. **Database** – Neon (PostgreSQL)

All services are **independently deployable** but share one Git repository.

---

## Pre-Deployment Checklist

Before deploying to production:

- [ ] All code merged to `main` branch
- [ ] Environment variables configured for each service
- [ ] Database backups configured
- [ ] SSL/TLS certificates ready
- [ ] Monitoring and logging setup
- [ ] Error tracking (Sentry) configured
- [ ] Rate limiting thresholds reviewed
- [ ] Security audit completed

---

## Database Setup (Neon PostgreSQL)

### Step 1: Create Neon Project

1. Go to [neon.tech](https://neon.tech) and sign up
2. Create a new project named "krikbuzz-live"
3. Select PostgreSQL 14 or latest
4. Set region close to your users

### Step 2: Get Connection String

1. In Neon Dashboard, click "Connection string"
2. Copy the PostgreSQL connection string
3. Format: `postgresql://user:password@host:5432/database`

### Step 3: Set Environment Variable

Store `DATABASE_URL` securely in your deployment service.

### Step 4: Run Initial Migration

Before launching backend, run:

```bash
DATABASE_URL="your-neon-url" npm run migrate:prod
```

This creates all tables in production.

### Step 5: Verify Database

Test connection:

```bash
npx prisma studio
```

---

## Backend Deployment (Render)

### Step 1: Create Render Web Service

1. Go to [render.com](https://render.com)
2. Click "New+" → "Web Service"
3. Connect your GitHub repository
4. Select `krikbuzz-live` repository

### Step 2: Configure Service

**Service Details**:
- Name: `krikbuzz-live-backend`
- Region: Select based on users
- Branch: `main`
- Root Directory: `backend`

**Build & Deploy**:
- Build Command: `npm install`
- Start Command: `npm start`
- Plan: Starter ($7/month) or Professional

### Step 3: Set Environment Variables

In Render Dashboard → Environment:

```
DATABASE_URL=postgresql://user:password@host:5432/database
JWT_SECRET=your-secret-key-min-32-chars-change-this
JWT_EXPIRES_IN=7d
CLIENT_URL=https://krikbuzz-live.vercel.app
PORT=5000
NODE_ENV=production
```

**Security Note**: Use strong random secret for `JWT_SECRET`:
```bash
# Generate secure secret (Linux/Mac)
openssl rand -base64 32

# Or use online generator
# https://www.lastpass.com/features/password-generator
```

### Step 4: Deploy

1. Push code to `main` branch
2. Render automatically triggers build
3. Service deploys to production URL
4. Example: `https://krikbuzz-live-backend.onrender.com`

### Step 5: Verify Backend

```bash
curl https://krikbuzz-live-backend.onrender.com/api/health
```

Expected response:
```json
{
  "success": true,
  "message": "Server is running"
}
```

### Step 6: Monitor Deployment

- Check Render logs: **Logs** tab
- View build history: **Deploys** tab
- Set up alerts: **Alerts** tab

---

## Frontend Deployment (Vercel)

### Step 1: Create Vercel Project

1. Go to [vercel.com](https://vercel.com)
2. Click "New Project"
3. Import your GitHub repository `krikbuzz-live`

### Step 2: Configure Project

**Project Settings**:
- Project Name: `krikbuzz-live`
- Framework: React
- Root Directory: `frontend`

**Build Settings**:
- Build Command: `npm run build`
- Output Directory: `dist`
- Install Command: `npm install`

### Step 3: Set Environment Variables

In Vercel Dashboard → Settings → Environment Variables:

```
VITE_API_BASE_URL=https://krikbuzz-live-backend.onrender.com/api
```

**Note**: Use your actual backend URL (from Render)

### Step 4: Deploy

1. Push code to `main` branch
2. Vercel automatically deploys
3. Frontend available at: `https://krikbuzz-live.vercel.app`

### Step 5: Verify Frontend

1. Visit `https://krikbuzz-live.vercel.app`
2. Check console for errors
3. Test landing page loads
4. Verify navigation works

---

## DNS Configuration

### Point Domain to Vercel

1. Purchase domain (Namecheap, GoDaddy, etc.)
2. Update nameservers to Vercel:
   - `ns1.vercel-dns.com`
   - `ns2.vercel-dns.com`
3. In Vercel Dashboard → Domains
4. Add your domain: `krikbuzz-live.com`
5. Wait for DNS propagation (5-30 minutes)

### Setup Production URLs

After domain is set up:

**Frontend**: `https://krikbuzz-live.com` (Vercel)

**Backend**: Can use subdomain
- Option 1: Use Render's auto-generated URL (easier)
- Option 2: Set up `api.krikbuzz-live.com` pointing to Render

For Option 2, in Render:
1. Settings → Custom Domain
2. Add `api.krikbuzz-live.com`
3. Update CNAME record with DNS provider

---

## Post-Deployment Configuration

### Update Backend Environment

After frontend URL is live, update backend environment:

```
CLIENT_URL=https://krikbuzz-live.com
```

This enables correct CORS settings.

### Update Frontend Environment

After confirming backend URL:

```
VITE_API_BASE_URL=https://api.krikbuzz-live.com/api
```

Or use Render's direct URL if not using custom domain.

### Test Authentication Flow

1. Visit frontend: `https://krikbuzz-live.com`
2. Click "Sign Up"
3. Create test account
4. Verify backend receives request
5. Check database for new user

---

## Monitoring & Logging

### Backend Monitoring (Render)

1. **Logs**: Real-time application logs
2. **Metrics**: CPU, memory, requests
3. **Alerts**: Email notifications on errors
4. **Environment**: View current env vars

### Frontend Monitoring (Vercel)

1. **Deployments**: View all deployments
2. **Analytics**: Performance metrics
3. **Integrations**: Connect to Sentry or similar

### Database Monitoring (Neon)

1. **Dashboard**: Connection status
2. **Metrics**: Query performance
3. **Backups**: Automatic daily backups
4. **Logs**: Query logs

### Add Error Tracking (Sentry)

1. Sign up at [sentry.io](https://sentry.io)
2. Create projects for backend and frontend
3. Install Sentry SDKs:

**Backend**:
```bash
npm install @sentry/node
```

**Frontend**:
```bash
npm install @sentry/react
```

4. Initialize in code and add environment variable:
```
SENTRY_DSN=your-sentry-dsn
```

---

## Scaling Strategy

### As Users Grow

**Phase 1 Scaling**:
- Vercel: Auto-scales (no action needed)
- Render: Upgrade to Professional or higher
- Neon: Upgrade to paid tier

**Phase 2 Scaling**:
- Backend: Deploy multiple instances with load balancer
- Database: Add read replicas
- CDN: Serve static assets from edge

---

## Backup & Disaster Recovery

### Database Backups

Neon provides automatic daily backups. To restore:

1. Neon Dashboard → Backups
2. Select restore point
3. Confirm restore

### Application Backups

1. Entire codebase on GitHub
2. All secrets in secure vault
3. Database schema tracked in Prisma migrations

### Recovery Plan

If production fails:

1. **Code Issue**: Revert to previous commit, redeploy
2. **Database Issue**: Restore from Neon backup
3. **Service Down**: Render/Vercel will auto-recover

---

## Security Best Practices

### Secrets Management

**Never commit secrets to Git!**

Store securely in:
- Render Environment Variables
- Vercel Environment Variables
- 1Password, LastPass, or similar vault

### API Security

- ✅ HTTPS only
- ✅ Rate limiting enabled
- ✅ CORS configured
- ✅ Helmet security headers
- ✅ JWT token validation
- ✅ Password hashing

### Regular Audits

- Weekly: Check logs for errors
- Monthly: Review access patterns
- Quarterly: Security audit
- Yearly: Penetration testing

---

## Performance Optimization

### Frontend Optimization

1. **Code Splitting**: Vite automatically chunks routes
2. **Lazy Loading**: React Router lazy components
3. **Caching**: Browser cache configured
4. **Compression**: Gzip enabled by Vercel

**Measure**:
```bash
npm run build
# Check dist/ size
```

### Backend Optimization

1. **Database Indexes**: Strategic indexes on User, Match
2. **Connection Pooling**: Neon provides pooling
3. **Caching**: Add Redis for sessions (Phase 2)
4. **Compression**: gzip enabled with Helmet

---

## Zero-Downtime Deployment

### Frontend (Vercel)

Vercel handles zero-downtime automatically:
- Blue-green deployment
- Traffic shifts gradually
- Rollback available instantly

### Backend (Render)

1. Enable zero-downtime deploys:
   - Settings → Deploys
   - Check "Auto-deploy on push"
2. Render gracefully transitions traffic
3. Database migrations run before switching

### Database Migrations

Always test migrations locally first:

```bash
npm run migrate
# Test migration locally
npm run db:push # Push to production
```

---

## Cost Estimation

| Service | Plan | Cost/Month |
|---------|------|-----------|
| Vercel | Hobby (free) | $0 |
| Render | Starter | $7 |
| Neon | Starter ($9 credits) | Free* |
| **Total** | | **~$7/month** |

*Neon free tier includes $9/month usage credits

**Production Upgrade** (at scale):
- Vercel Pro: $20
- Render Professional: $25+
- Neon Paid: $50+
- **Total**: ~$95/month

---

## Rollback Procedure

If deployment has issues:

### Vercel (Frontend)

1. Dashboard → Deployments
2. Find previous successful deployment
3. Click "Redeploy"
4. Wait for redeploy
5. Verify at `https://krikbuzz-live.vercel.app`

### Render (Backend)

1. Dashboard → Deploys
2. Find previous working deployment
3. Click "Resume" or "Redeploy"
4. Monitor logs during redeployment
5. Test health endpoint

### Database

If migration fails:

1. Neon Dashboard → Backups
2. Restore to pre-migration point
3. Fix migration in code
4. Test locally
5. Redeploy backend with fixed migration

---

## Support & Troubleshooting

### Common Issues

**Frontend won't load**:
- Check Vercel logs
- Verify VITE_API_BASE_URL is set
- Clear browser cache

**Backend 500 errors**:
- Check Render logs
- Verify DATABASE_URL is correct
- Check Neon database status

**Login fails**:
- Verify JWT_SECRET is set
- Check database connection
- Review auth logs

**CORS errors**:
- Verify CLIENT_URL is correct
- Check Vercel URL format
- Ensure trailing slash consistency

### Support Contacts

- **Vercel**: vercel.com/support
- **Render**: render.com/support
- **Neon**: neon.tech/support

---

## Maintenance Schedule

| Task | Frequency | Owner |
|------|-----------|-------|
| Monitor logs | Daily | DevOps |
| Check uptime | Weekly | DevOps |
| Review errors | Weekly | Backend Dev |
| Database backup | Daily (auto) | System |
| Security audit | Monthly | DevOps |
| Performance review | Monthly | DevOps |
| Dependency updates | Quarterly | Dev Team |

---

## Summary

Krikbuzz Live uses industry-standard deployment platforms:

- **Frontend**: Vercel (100% uptime SLA)
- **Backend**: Render (99.9% uptime SLA)
- **Database**: Neon (99.99% uptime SLA, enterprise backups)

This architecture provides:
- ✅ Automatic scaling
- ✅ Zero-downtime deployments
- ✅ Global CDN
- ✅ Automatic backups
- ✅ Error tracking
- ✅ Cost-effective (~$7-100/month)

Ready to serve thousands of cricket fans worldwide!

---
