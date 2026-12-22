# Krikbuzz Live – Live Cricket Prediction & Commentary Platform

**Phase 3: Real-Time WebSocket Hub & Reconnection Recovery** ✅ COMPLETE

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

### Phase 3 (Completed) ✅
- **WebSocket Real-Time Updates**: Live ball-by-ball delivery broadcast to all connected clients
- **Race-Safe Reconnection**: Guarantees no missed deliveries during reconnection recovery
- **Sequence-Based Replay**: Clients receive all historical deliveries after disconnect
- **Connection Management**: Automatic heartbeat, dead connection cleanup, slow client handling
- **Secure WebSocket**: JWT token validation, match ID verification, message validation
- **Frontend Real-Time Integration**: WebSocket connection, automatic reconnection, connection status UI
- **Comprehensive Testing**: 39 WebSocket tests + 24 existing tests (63/63 passing)

### Phase 4 (Planned)
- Groq AI commentary generation
- User predictions with accuracy tracking
- Live chat with moderation
- Match statistics and analytics

## 📁 Project Structure

```
krikbuzz-live/
├── backend/                    Express + PostgreSQL + Prisma + WebSocket
│   ├── src/
│   │   ├── modules/
│   │   │   ├── scoring/        Cricket scoring engine
│   │   │   │   ├── scoringEngine.js
│   │   │   │   ├── scoringService.js
│   │   │   │   └── scoringValidator.js
│   │   │   ├── simulator/      Demo match simulator
│   │   │   │   ├── simulatorService.js
│   │   │   │   └── simulatorEngine.js
│   │   │   └── realtime/       WebSocket real-time updates (NEW)
│   │   │       ├── websocketServer.js
│   │   │       ├── connectionManager.js
│   │   │       ├── matchBroadcaster.js
│   │   │       ├── replayService.js
│   │   │       ├── websocketValidator.js
│   │   │       ├── websocketAuth.js
│   │   │       └── index.js
│   │   ├── controllers/        matchController.js
│   │   ├── routes/             matchRoutes.js
│   │   ├── middleware/
│   │   ├── services/
│   │   ├── validators/
│   │   └── app.js
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   └── tests/
│       ├── scoring.test.js     (14 tests ✅)
│       ├── simulator.test.js   (10 tests ✅)
│       └── websocket.test.js   (39 tests ✅ NEW)
│
├── frontend/                   React + Vite + Tailwind + WebSocket
│   ├── src/
│   │   ├── pages/
│   │   │   ├── MatchesPage.jsx
│   │   │   └── MatchDetailsPage.jsx (updated with WebSocket)
│   │   ├── components/
│   │   │   ├── match/
│   │   │   │   ├── LiveScoreboard.jsx
│   │   │   │   ├── MatchHeader.jsx
│   │   │   │   ├── RecentBalls.jsx
│   │   │   │   ├── InningsSummary.jsx
│   │   │   │   ├── ConnectionStatus.jsx (NEW)
│   │   │   │   └── LiveIndicator.jsx (NEW)
│   │   │   └── Navbar.jsx
│   │   ├── services/
│   │   │   ├── api.js
│   │   │   └── websocketService.js (NEW)
│   │   ├── hooks/
│   │   │   ├── useAuth.js
│   │   │   └── useMatchWebSocket.js (NEW)
│   │   └── App.jsx
│
├── docs/
│   ├── ARCHITECTURE.md         (updated with WebSocket architecture)
│   ├── API.md                  (updated with WebSocket endpoint)
│   ├── BUILD_LOG.md            (cumulative build log with Phase 3)
│   ├── DATABASE_DESIGN.md
│   └── DEPLOYMENT_PLAN.md
│
└── README.md                   (This file, updated)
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

**4. Run Tests**
```bash
npm test  # 63/63 tests pass ✅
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
- Watch live scoring update in real-time via WebSocket

## 📊 API Endpoints

### Public REST Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Server health check |
| GET | `/api/matches` | List all matches with scores |
| GET | `/api/matches/:id` | Get match details |
| GET | `/api/matches/:id/balls?since=0` | Get ball-by-ball history |
| GET | `/api/matches/:id/scorecard` | Get detailed scorecard |
| POST | `/api/matches/demo/initialize` | Start demo match |

### Admin-Only REST Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/matches/:id/delivery` | Record delivery |
| POST | `/api/matches/:id/simulate` | Start simulator |

### WebSocket Endpoint (NEW)

```
ws://localhost:5000/ws?matchId=demo&since=0
wss://your-domain.com/ws?matchId=demo&since=0 (production)
```

**Parameters:**
- `matchId`: Match to subscribe to (required)
- `since`: Last received sequence number (default: 0)

**Message Types:**

1. **Connected** (server → client, after connection)
```json
{
  "type": "connected",
  "matchId": "demo",
  "lastSeq": 0
}
```

2. **Ball** (server → client, for each delivery)
```json
{
  "type": "ball",
  "matchId": "demo",
  "seq": 1,
  "data": {
    "overNumber": 0,
    "ballInOver": 0,
    "batter": "Kohli",
    "bowler": "Starc",
    "batterRuns": 0,
    "extraRuns": 0,
    "totalRuns": 0,
    "isLegal": true,
    "isWicket": false,
    "commentary": "First ball of the match"
  },
  "replay": false
}
```

3. **Replay Complete** (server → client, after all historical deliveries)
```json
{
  "type": "replay_complete",
  "matchId": "demo",
  "lastSeq": 25
}
```

4. **Match Status** (server → client, on status changes)
```json
{
  "type": "match_status",
  "matchId": "demo",
  "data": {
    "status": "LIVE",
    "currentInnings": 1
  }
}
```

5. **Error** (server → client, on errors)
```json
{
  "type": "error",
  "code": "INVALID_MATCH",
  "message": "The requested match does not exist."
}
```

## 🧪 Testing

**63 Tests - All Passing ✅**

```bash
cd backend
npm test                # Run all tests
npm run test:scoring    # Scoring engine tests (14)
npm run test:simulator  # Simulator tests (10)
npm run test:websocket  # WebSocket tests (39) ✅ NEW
```

### Test Coverage

**Scoring Engine (14 tests):**
- Dot ball, single, double, triple
- Four and six runs
- Wide, no-ball, bye, leg-bye
- Wickets and dismissals
- Over calculation, run-rate calculation

**Simulator (10 tests):**
- Deterministic random generation
- Delivery type distribution (70/15/15)
- Realistic batter/bowler rotation
- Wicket handling

**WebSocket (39 tests) - NEW:**
- Connection manager (add, remove, broadcast)
- Parameter validation (matchId, since)
- Ball message validation
- Broadcaster functionality
- Replay service (high-water mark, missed deliveries)
- Reconnection scenarios (immediate, delayed)
- Duplicate delivery prevention
- Race-safe replay/live transition

## 🎨 Frontend Features

### Pages
- **Landing Page**: Hero section with features
- **Matches**: Browse all matches with live scores
- **Match Details**: Live scoreboard with real-time WebSocket updates (NEW)
- **Dashboard**: User dashboard (Phase 1)
- **Profile**: User profile (Phase 1)

### Components
- **LiveScoreboard**: Current runs, wickets, overs, run rate
- **MatchHeader**: Team badges, match status, live indicator
- **RecentBalls**: Last 6 deliveries visualization
- **InningsSummary**: Innings statistics
- **ConnectionStatus**: WebSocket connection state indicator (NEW)
- **LiveIndicator**: "Live" badge when connected (NEW)

### Real-Time Updates
- WebSocket-driven delivery updates (< 1 second latency)
- Automatic reconnection with exponential backoff
- Race-safe replay of missed deliveries
- Connection status display
- Live/offline indicator

### UI/UX
- Premium dark sports theme
- Cricket color scheme (blue, green, orange, red)
- Responsive mobile-first design
- Real-time WebSocket updates (primary)
- REST API fallback for initial data
- Smooth animations and transitions

## 🏗️ Architecture

### Backend
- **Modular Design**: Scoring, Simulator, and Realtime as separate modules
- **Service Layer**: Business logic separated from controllers
- **Database Transactions**: Ensures data consistency
- **Error Handling**: Centralized error handler
- **Validation**: Zod schemas for all inputs

### WebSocket Architecture (NEW)

**Key Components:**
1. **WebSocket Server** (`websocketServer.js`)
   - Handles HTTP upgrade requests
   - Manages client connections
   - Implements race-safe replay/live transition

2. **Connection Manager** (`connectionManager.js`)
   - Tracks active connections by match
   - Provides broadcast functionality
   - Manages event buffering during replay
   - Heartbeat for dead connection cleanup

3. **Match Broadcaster** (`matchBroadcaster.js`)
   - Publishes ball events to subscribed clients
   - Maintains high-water mark per match
   - Prevents duplicate broadcasts

4. **Replay Service** (`replayService.js`)
   - Queries historical deliveries from database
   - Establishes replay boundary
   - Handles reconnection recovery

5. **WebSocket Validator** (`websocketValidator.js`)
   - Validates connection parameters
   - Sanitizes error messages
   - Enforces message size limits

**Delivery Flow:**
```
Demo Simulator
     ↓
Scoring Engine (processes delivery)
     ↓
PostgreSQL Transaction (persists)
     ↓
Transaction Commits
     ↓
WebSocket Broadcaster (publishes)
     ↓
Connected Clients (receive in < 1 second)
```

**Race-Safe Reconnection:**
1. Client connects with `since=25`
2. Server registers connection
3. Server captures high-water mark (e.g., seq=35)
4. Server queries database for deliveries seq 26-35
5. Server sends replay messages to client
6. During replay, new deliveries (36+) are buffered
7. After replay completes, buffered deliveries are flushed
8. Client then receives live deliveries
9. Result: No deliveries lost or duplicated

### Frontend
- **Context API**: Global authentication state
- **React Router**: Client-side routing
- **WebSocket Service**: Singleton for connection management
- **Custom Hooks**: `useMatchWebSocket` for real-time integration
- **Tailwind CSS**: Utility-first styling
- **Components**: Reusable, composable architecture

### Database
- **PostgreSQL**: Production-grade relational DB
- **Prisma ORM**: Type-safe database access
- **Migrations**: Version-controlled schema changes
- **Indexes**: Optimized query performance
- **Constraints**: Enforced data integrity

## 🔐 Security

- JWT authentication with 7-day expiration
- bcryptjs password hashing (10 salt rounds)
- Role-based authorization (FAN/ADMIN)
- Request validation with Zod
- Rate limiting (15 req/15min general, 5 req/15min auth)
- Helmet security headers
- CORS whitelisted
- WebSocket message validation
- Sanitized error messages (no internal details leaked)
- Connection size limits and heartbeat checks

## 🚢 Deployment

### Backend (Render)
```bash
cd backend
npm run migrate:prod
npm start
```

**Environment Variables:**
```
DATABASE_URL=postgresql://...
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d
CLIENT_URL=https://your-frontend.com
PORT=5000
NODE_ENV=production
```

### Frontend (Vercel)
```bash
cd frontend
npm run build
# Deploy dist/ to Vercel
```

**Environment Variables:**
```
VITE_API_BASE_URL=https://your-backend.com
```

The frontend automatically derives the WebSocket URL from the API base URL:
- API: `https://api.example.com` → WebSocket: `wss://api.example.com/ws`
- Local: `http://localhost:5000` → WebSocket: `ws://localhost:5000/ws`

### Database (Neon PostgreSQL)
1. Create Neon project
2. Set DATABASE_URL in backend
3. Run migrations

## 📈 Performance

- **Frontend Build**: 270 KB gzipped (7 KB increase for WebSocket integration)
- **WebSocket Delivery Latency**: < 1 second under normal conditions
- **Connection Overhead**: ~2 KB per connection
- **Replay Performance**: O(n) where n = missed deliveries
- **Database Transactions**: Atomic delivery persistence
- **Automatic Reconnection**: Exponential backoff (1s → 30s max)
- **Dead Connection Cleanup**: 30-second heartbeat interval

## 🗺️ Roadmap

### Phase 4 (Upcoming)
- Groq AI for match commentary
- User predictions with accuracy tracking
- Live chat with moderation
- Match statistics and analytics

### Phase 5+
- Mobile app (React Native)
- Push notifications
- Social features (followers, leaderboards)
- Admin dashboard
- Match scheduling and management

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
npm run test:websocket # Run WebSocket tests only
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

## 🧪 Testing WebSocket Locally

### Using websocat (or any WebSocket client)
```bash
# Install websocat (macOS/Linux)
brew install websocat

# Connect to WebSocket
websocat "ws://localhost:5000/ws?matchId=demo&since=0"

# You should see:
# {"type":"connected","matchId":"demo","lastSeq":0}
# {"type":"ball","seq":1,"data":{...},"replay":false}
# ... more deliveries ...
```

### Using node-ws (included in backend)
```bash
node -e "
const ws = new (require('ws'))('ws://localhost:5000/ws?matchId=demo&since=0');
ws.on('open', () => console.log('Connected'));
ws.on('message', (data) => console.log(JSON.parse(data)));
ws.on('error', (err) => console.error(err));
"
```

### Using Browser Console
```javascript
// Open http://localhost:5173 in browser and run in console
const ws = new WebSocket('ws://localhost:5000/ws?matchId=demo&since=0');
ws.onmessage = (event) => console.log(JSON.parse(event.data));
ws.onerror = (err) => console.error(err);
```

## 🐛 Known Issues

None - Phase 3 is complete and fully functional.

## 📞 Support

For issues or questions, refer to the documentation in `/docs` folder or the cumulative `BUILD_LOG.md`.

---

**Current Version**: Phase 3 ✅  
**Last Updated**: December 21, 2026  
**Status**: Production Ready  
**Tests**: 63/63 Passing ✅  
**Build**: Successful ✅  
**WebSocket**: Ready for Production ✅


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

