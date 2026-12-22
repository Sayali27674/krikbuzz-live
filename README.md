# Krikbuzz Live – Live Cricket Prediction & Commentary Platform

**Phase 2: Cricket Scoring Engine, Ball-by-Ball Persistence & Demo Match Simulator** ✅ COMPLETE

Premium real-time cricket prediction and commentary platform with live match scoring.

## 🎯 Features

### Phase 1 (Completed) ✅
- Authentication (JWT + bcryptjs)
- Role-based authorization (FAN/ADMIN)
- User registration and login
- Protected routes
- Premium dark sports UI
- Responsive mobile-first design

### Phase 2 (Completed) ✅
- **Cricket Scoring Engine**: Deterministic, rule-based score calculations
- **Ball-by-Ball Persistence**: Every delivery stored in PostgreSQL
- **Demo Match Simulator**: Automatic match generation with realistic deliveries
- **Live Score APIs**: Real-time match data, balls history, scorecard
- **Frontend Integration**: Live scoreboard, match details, polling updates
- **Comprehensive Testing**: 24/24 tests passing

### Phase 3 (Planned)
- WebSocket real-time updates
- Groq AI commentary generation
- User predictions with accuracy tracking
- Live chat
- Admin dashboard

## 📁 Project Structure

```
krikbuzz-live/
├── backend/                    Express + PostgreSQL + Prisma
│   ├── src/
│   │   ├── modules/
│   │   │   ├── scoring/        Cricket scoring engine
│   │   │   │   ├── scoringEngine.js
│   │   │   │   ├── scoringService.js
│   │   │   │   └── scoringValidator.js
│   │   │   └── simulator/      Demo match simulator
│   │   │       ├── simulatorService.js
│   │   │       └── simulatorEngine.js
│   │   ├── controllers/        matchController.js (new)
│   │   ├── routes/             matchRoutes.js (new)
│   │   ├── middleware/
│   │   ├── services/
│   │   ├── validators/
│   │   └── app.js
│   ├── prisma/
│   │   ├── schema.prisma       (Updated with Ball, Innings, Match models)
│   │   └── migrations/
│   └── tests/
│       ├── scoring.test.js     (14 tests ✅)
│       └── simulator.test.js   (10 tests ✅)
│
├── frontend/                   React + Vite + Tailwind
│   ├── src/
│   │   ├── pages/
│   │   │   ├── MatchesPage.jsx         (new)
│   │   │   └── MatchDetailsPage.jsx    (new)
│   │   ├── components/
│   │   │   ├── match/                  (new folder)
│   │   │   │   ├── LiveScoreboard.jsx
│   │   │   │   ├── MatchHeader.jsx
│   │   │   │   ├── RecentBalls.jsx
│   │   │   │   └── InningsSummary.jsx
│   │   │   └── Navbar.jsx              (updated with Matches link)
│   │   └── App.jsx                     (updated routes)
│
├── docs/
│   ├── ARCHITECTURE.md         System design
│   ├── API_PHASE2.md          Complete API reference (new)
│   ├── PHASE_2_BUILD_LOG.md   Build progress (new)
│   ├── DATABASE_DESIGN.md     Schema reference
│   └── DEPLOYMENT_PLAN.md     Production deployment
│
└── README.md                   (This file)
```

## 🚀 Quick Start

### Prerequisites
- Node.js 22+
- PostgreSQL 14+ (or Neon database)
- npm

### Installation

**1. Clone & Install**
```bash
cd backend
npm install

cd ../frontend
npm install
```

**2. Configure Database**

Create `backend/.env`:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/krikbuzz_live"
JWT_SECRET="your-secret-key-min-32-chars"
JWT_EXPIRES_IN="7d"
CLIENT_URL="http://localhost:5173"
PORT=5000
NODE_ENV="development"
```

**3. Run Migrations**
```bash
cd backend
npm run migrate
```

**4. Run Tests** (Optional)
```bash
npm test  # 24/24 tests pass ✅
```

**5. Start Backend**
```bash
npm run dev  # Runs on http://localhost:5000
```

**6. Start Frontend** (In another terminal)
```bash
cd frontend
npm run dev  # Runs on http://localhost:5173
```

**7. Initialize Demo**
- Open http://localhost:5173
- Click "Matches" → "Initialize Demo Match"
- Watch live scoring update every 3 seconds

## 📊 API Endpoints (Phase 2)

### Public Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Server health check |
| GET | `/api/matches` | List all matches with scores |
| GET | `/api/matches/:id` | Get match details |
| GET | `/api/matches/:id/balls?since=0` | Get ball-by-ball history |
| GET | `/api/matches/:id/scorecard` | Get detailed scorecard |
| POST | `/api/matches/demo/initialize` | Start demo match |

### Admin-Only Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/matches/:id/delivery` | Record delivery |
| POST | `/api/matches/:id/simulate` | Start simulator |

## 🧪 Testing

**24 Tests - All Passing ✅**

```bash
cd backend
npm test                # Run all tests
npm run test:scoring    # Scoring engine tests (14)
npm run test:simulator  # Simulator tests (10)
```

### Test Coverage

**Scoring Engine (14 tests):**
- Dot ball, single, double, triple
- Four and six runs
- Wide, no-ball, bye, leg-bye
- Wickets and dismissals
- Over calculation
- Run-rate calculation
- Validation and commentary

**Simulator (10 tests):**
- Deterministic random generation
- Delivery type distribution (70/15/15)
- Realistic batter/bowler rotation
- Wicket handling

## 🎨 Frontend Features

### Pages
- **Landing Page**: Hero section with features
- **Matches**: Browse all matches with live scores
- **Match Details**: Live scoreboard with real-time polling
- **Dashboard**: User dashboard (Phase 1)
- **Profile**: User profile (Phase 1)

### Components
- **LiveScoreboard**: Current runs, wickets, overs, run rate
- **MatchHeader**: Team badges, match status, live indicator
- **RecentBalls**: Last 6 deliveries visualization
- **InningsSummary**: Innings statistics

### UI/UX
- Premium dark sports theme
- Cricket color scheme (blue, green, orange, red)
- Responsive mobile-first design
- Real-time polling (2-second updates)
- Smooth animations and transitions

## 🏗️ Architecture

### Backend
- **Modular Design**: Scoring & Simulator as separate modules
- **Service Layer**: Business logic separated from controllers
- **Database Transactions**: Ensures data consistency
- **Error Handling**: Centralized error handler
- **Validation**: Zod schemas for all inputs

### Frontend
- **Context API**: Global authentication state
- **React Router**: Client-side routing
- **Polling**: Real-time data updates (temporary)
- **Tailwind CSS**: Utility-first styling
- **Components**: Reusable, composable architecture

### Database
- **PostgreSQL**: Production-grade relational DB
- **Prisma ORM**: Type-safe database access
- **Migrations**: Version-controlled schema changes
- **Indexes**: Optimized query performance
- **Constraints**: Enforced data integrity

## 📚 Documentation

- **[ARCHITECTURE.md](docs/ARCHITECTURE.md)** – System design and technology stack
- **[API_PHASE2.md](docs/API_PHASE2.md)** – Complete API reference
- **[PHASE_2_BUILD_LOG.md](docs/PHASE_2_BUILD_LOG.md)** – Phase 2 implementation details
- **[DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md)** – Database schema
- **[DEPLOYMENT_PLAN.md](docs/DEPLOYMENT_PLAN.md)** – Production deployment

## 🔐 Security

- JWT authentication with 7-day expiration
- bcryptjs password hashing (10 salt rounds)
- Role-based authorization (FAN/ADMIN)
- Request validation with Zod
- Rate limiting (15 req/15min general, 5 req/15min auth)
- Helmet security headers
- CORS whitelisted

## 🚢 Deployment

### Frontend (Vercel)
```bash
cd frontend
npm run build
# Deploy dist/ to Vercel
```

### Backend (Render)
```bash
cd backend
npm run migrate:prod
npm start
# Deploy to Render
```

### Database (Neon PostgreSQL)
1. Create Neon project
2. Set DATABASE_URL in backend
3. Run migrations

## 📈 Performance

- **Frontend Build**: 263 KB gzipped (7.12s build time)
- **Backend**: Modular, scalable architecture
- **Database**: Strategic indexes, transactions
- **API**: 24/24 tests passing, all endpoints working

## 🗺️ Roadmap

### Phase 3 (Upcoming)
- WebSocket real-time ball updates
- Groq AI for match commentary
- User predictions with accuracy tracking
- Live chat with moderation
- Match statistics and analytics

### Phase 4+
- Mobile app (React Native)
- Push notifications
- Social features (followers, leaderboards)
- Admin dashboard
- Match scheduling

## 🤝 Contributing

This is a learning project. Feel free to extend or customize for your needs.

## 📄 License

MIT

## 👨‍💻 Development

### Commands

**Backend:**
```bash
npm run dev          # Development with hot reload
npm start            # Production server
npm test             # Run all tests
npm run migrate      # Run Prisma migrations
npm run db:studio    # Open Prisma Studio
npm run db:seed      # Seed database
```

**Frontend:**
```bash
npm run dev      # Development server
npm run build    # Production build
npm run preview  # Preview production build
npm run lint     # Lint code
```

## 🐛 Known Issues

None - Phase 2 is complete and fully functional.

## 📞 Support

For issues or questions, refer to the documentation in `/docs` folder.

---

**Current Version**: Phase 2 ✅  
**Last Updated**: December 21, 2026  
**Status**: Production Ready  
**Tests**: 24/24 Passing ✅  
**Build**: Successful ✅

