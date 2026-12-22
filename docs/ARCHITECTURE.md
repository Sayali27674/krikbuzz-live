# Krikbuzz Live – Architecture Design (Phases 1-3)

## System Overview

Krikbuzz Live is a premium real-time cricket prediction and commentary platform built with modern web technologies.

### High-Level Architecture (Phase 3)

```
┌─────────────────────────────────────────────────────────────┐
│                    USER BROWSER                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  React 18 Application (Vite)                        │   │
│  │  - Premium Dark UI (Tailwind CSS)                   │   │
│  │  - Client-Side Routing (React Router)               │   │
│  │  - Global Auth Context                              │   │
│  │  - WebSocket Real-Time Updates (NEW)                │   │
│  │  - Automatic Reconnection (NEW)                     │   │
│  │  - Responsive Mobile-First Design                   │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────┬──────────────────────────────────────┘
      │               │ HTTPS + JWT Token (REST)
      │               │ WSS + Query Params (WebSocket)
      │               │
┌─────▼───────────────▼──────────────────────────────────────┐
│                   BACKEND API + WebSocket                  │
│  ┌─────────────────────────────────────────────────────┐  │
│  │  Express.js Server (Node.js 22)                     │  │
│  │  - REST API Endpoints                               │  │
│  │  - JWT Authentication Middleware                    │  │
│  │  - Role-Based Authorization                         │  │
│  │  - Helmet Security Headers                          │  │
│  │  - Rate Limiting                                    │  │
│  │  - Centralized Error Handling                       │  │
│  │  ┌─────────────────────────────────────────────┐   │  │
│  │  │ WebSocket Server (ws library) (NEW)         │   │  │
│  │  │ - Real-time ball broadcasting                │   │  │
│  │  │ - Race-safe reconnection recovery            │   │  │
│  │  │ - Connection management & heartbeat          │   │  │
│  │  │ - Sequence-based replay                      │   │  │
│  │  └─────────────────────────────────────────────┘   │  │
│  └─────────────────────────────────────────────────────┘  │
│  ┌──────────────────────┬─────────────────────────────┐  │
│  │ Cricket Logic        │ Real-Time Updates (NEW)     │  │
│  │  Scoring Engine      │  Connection Manager         │  │
│  │  Simulator           │  Match Broadcaster          │  │
│  │  Validation          │  Replay Service             │  │
│  │                      │  WebSocket Auth & Validation│  │
│  └──────────────────────┴─────────────────────────────┘  │
│  ┌─────────────────────────────────────────────────────┐  │
│  │  Prisma ORM                                         │  │
│  │  - Type-Safe Database Access                        │  │
│  │  - Atomic Transactions                              │  │
│  │  - Automated Migrations                             │  │
│  │  - Query Builder                                    │  │
│  └─────────────────────────────────────────────────────┘  │
└─────────────────────┬──────────────────────────────────────┘
                      │ SQL Protocol + Transactions
                      │
┌─────────────────────▼──────────────────────────────────────┐
│                   POSTGRESQL DATABASE                      │
│  - User Accounts & Roles                                  │
│  - Matches & Innings                                      │
│  - Ball-by-Ball Data (Sequence-based)                     │
│  - Predictions & Commentary                               │
│  - Live Chat Messages                                     │
│  - Match Events                                           │
│  ✓ Transaction Support for Delivery Atomicity             │
│  ✓ Indexes on (matchId, seq) for Replay Performance       │
└──────────────────────────────────────────────────────────┘
```

## Technology Stack

### Frontend
| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Build** | Vite | Fast dev server & optimized builds |
| **Framework** | React 18 | UI components & state management |
| **Styling** | Tailwind CSS | Premium dark sports UI |
| **Routing** | React Router v6 | Client-side navigation |
| **HTTP** | Axios | API communication |
| **WebSocket** | Native Browser API | Real-time updates |
| **State** | React Context | Global authentication |
| **Icons** | Lucide React | Premium icon set |
| **Language** | JavaScript ES6+ | Modern syntax |

### Backend
| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Runtime** | Node.js 22 | JavaScript runtime |
| **Framework** | Express.js | REST API & middleware |
| **WebSocket** | ws (8.14.2) | Real-time communication |
| **Database** | PostgreSQL | Relational data storage |
| **ORM** | Prisma | Type-safe DB access |
| **Auth** | JWT (jsonwebtoken) | Stateless token auth |
| **Hashing** | bcryptjs | Secure password storage |
| **Validation** | Zod | Request schema validation |
| **Security** | Helmet | HTTP security headers |
| **Limits** | express-rate-limit | DDoS protection |
| **Language** | JavaScript ES6+ | Modern syntax |

## Data Model

### Entity Relationship Diagram

```
User (1) ──────────── (N) Match
  │                      │
  ├── (N) Prediction     ├── (N) Innings
  ├── (N) ChatMessage    │      └── (N) Ball (Sequence-based)
  └── (N) Commentary     ├── (N) Commentary
                         └── (N) MatchEvent
```

### Core Models

#### User
```
id: UUID (Primary Key)
email: String (Unique)
password: String (hashed)
name: String
role: Enum (fan | admin)
createdAt: DateTime
updatedAt: DateTime
```

#### Match
```
id: UUID (Primary Key)
title: String
teamA: String
teamB: String
venue: String
matchType: String (T20, ODI, Test)
status: Enum (scheduled | live | completed)
currentInnings: Int (1 or 2)
createdAt: DateTime
updatedAt: DateTime
```

#### Innings
```
id: UUID (Primary Key)
matchId: UUID (Foreign Key)
inningsNumber: Int (1 or 2)
battingTeam: String
bowlingTeam: String
totalRuns: Int
wickets: Int
legalBalls: Int (count of legal balls only)
status: Enum (ongoing | completed)
createdAt: DateTime
updatedAt: DateTime
```

#### Ball (Updated for Phase 3)
```
id: UUID (Primary Key)
matchId: UUID (Foreign Key)
inningsId: UUID (Foreign Key)
seq: Int (Unique per matchId, monotonically increasing)
overNumber: Int
ballInOver: Int (0-5)
batter: String
bowler: String
batterRuns: Int
extraRuns: Int
totalRuns: Int
extraType: String (WIDE, NO_BALL, BYE, LEG_BYE, null)
isLegal: Boolean
isWicket: Boolean
wicketType: String
dismissedPlayer: String
commentary: String
createdAt: DateTime

Indexes:
  - UNIQUE (matchId, seq) for fast replay queries
  - INDEX (matchId) for match filtering
  - INDEX (inningsId) for innings lookup
```

## WebSocket Architecture (Phase 3)

### WebSocket Server Components

```
WebSocket Server (port 5000/ws)
│
├── WebSocketServer (websocketServer.js)
│   └── Handles HTTP upgrade & client lifecycle
│
├── ConnectionManager (connectionManager.js)
│   ├── Tracks connections by matchId
│   ├── Manages broadcasts to subscribed clients
│   ├── Buffers events during replay
│   └── Implements heartbeat
│
├── MatchBroadcaster (matchBroadcaster.js)
│   ├── Publishes ball events to subscribers
│   ├── Maintains high-water mark per match
│   └── Prevents duplicate broadcasts
│
├── ReplayService (replayService.js)
│   ├── Queries historical deliveries
│   ├── Establishes replay boundary
│   └── Handles reconnection recovery
│
├── WebSocketValidator (websocketValidator.js)
│   ├── Validates connection parameters (matchId, since)
│   ├── Validates message structure
│   └── Enforces size limits
│
└── WebSocketAuth (websocketAuth.js)
    ├── Extracts JWT from query parameters
    ├── Verifies token signature
    └── Enforces authorization
```

### Connection Lifecycle

```
1. Client Connects
   ws://localhost:5000/ws?matchId=demo&since=25

2. Server Validates
   ├─ Verify matchId exists
   ├─ Validate since is non-negative integer
   └─ Accept connection

3. Send Connected Message
   {"type":"connected", "matchId":"demo", "lastSeq":25}

4. Race-Safe Replay
   ├─ Register connection with broadcaster
   ├─ Capture high-water mark (e.g., seq=35)
   ├─ Query database for balls seq 26-35
   ├─ Send replay messages (replay=true)
   ├─ Buffer any new deliveries (seq 36+)
   └─ Flush buffered deliveries

5. Live Broadcasting
   ├─ New deliveries broadcasted to all subscribers
   └─ Clients receive within < 1 second

6. Disconnect
   ├─ Remove from connection manager
   ├─ Cleanup resources
   └─ Send bye to other subscribers (if needed)
```

### Race-Safe Reconnection Algorithm

**Problem:** A client disconnects after seq 25, while deliveries 26-35 are recorded. When reconnecting:
- Must receive all missing deliveries (26-35)
- Must receive new deliveries (36+) after replay
- Must NOT lose any deliveries
- Must NOT send duplicates

**Solution:**

```
Time ─────────────────────────────────────────────
     │
     ├─ Client requests replay from seq 25
     │
     ├─ Server: Get high-water mark → seq = 35
     │  (This is the boundary: query DB for 26-35)
     │
     ├─ Server: Query DB for balls where seq > 25 AND seq ≤ 35
     │  → Returns [26, 27, 28, 29, 30, 31, 32, 33, 34, 35]
     │
     ├─ Server: Register connection with broadcaster
     │  (From this point, all new deliveries are buffered)
     │
     ├─ Server: Send replay messages to client
     │  → Sends seq 26, 27, 28 ... 35 with replay=true
     │
     ├─ During replay, new deliveries arrive (seq 36, 37)
     │  → These are buffered, NOT sent yet
     │
     ├─ Server: Replay complete
     │  → Send replay_complete message
     │
     ├─ Server: Flush buffered messages (seq 36, 37)
     │  → Sends buffered deliveries with replay=false
     │
     └─ Server: Continue with live deliveries (seq 38+)
        → Sent immediately as they arrive
```

**Key Guarantees:**
1. High-water mark captures the boundary BEFORE replaying
2. All deliveries between `since` and high-water are queried from DB
3. New deliveries during replay are buffered
4. Buffered deliveries sent in sequence order after replay
5. Live deliveries sent after buffer flush
6. No delivery sent twice (tracked by seq)

### Message Protocol

**1. Connection Established**
```json
{
  "type": "connected",
  "matchId": "demo",
  "lastSeq": 25
}
```

**2. Ball Delivery (Historical Replay)**
```json
{
  "type": "ball",
  "matchId": "demo",
  "seq": 26,
  "data": {
    "overNumber": 4,
    "ballInOver": 2,
    "batter": "Kohli",
    "bowler": "Starc",
    "batterRuns": 4,
    "extraRuns": 0,
    "totalRuns": 4,
    "extraType": null,
    "isLegal": true,
    "isWicket": false,
    "wicketType": null,
    "dismissedPlayer": null,
    "commentary": "Four off the inside edge"
  },
  "replay": true
}
```

**3. Ball Delivery (Live)**
```json
{
  "type": "ball",
  "matchId": "demo",
  "seq": 36,
  "data": { ... },
  "replay": false
}
```

**4. Replay Complete**
```json
{
  "type": "replay_complete",
  "matchId": "demo",
  "lastSeq": 35
}
```

**5. Match Status Update**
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

**6. Error**
```json
{
  "type": "error",
  "code": "INVALID_MATCH",
  "message": "The requested match does not exist."
}
```

### Integration with Scoring Engine

**Delivery Workflow:**

```
Simulator generates delivery
      ↓
Scoring Engine processes (validates, calculates runs)
      ↓
Prisma Transaction begins
      ├─ Insert Ball record (seq assigned by DB)
      ├─ Update Innings totals
      └─ Transaction commits
      ↓
getWebSocketServer().broadcastBall()
      ↓
ConnectionManager.broadcastToMatch()
      ├─ Send to all subscribed clients
      ├─ Update high-water mark
      └─ Track broadcast count
      ↓
Clients receive within < 1 second
```

**Critical: Broadcasting After Commit**
- WebSocket broadcast only happens AFTER transaction commits
- If transaction fails, delivery is NOT broadcast
- Database is source of truth for all deliveries

## Frontend WebSocket Integration

### WebSocket Service
```
websocketService (Singleton)
├── connect(matchId, since)
├── on(event, callback)
├── emit(event, data)
├── getConnectionState()
├── isConnected()
├── isReconnecting()
├── getLastSeq()
└── disconnect()
```

### Custom Hook
```
useMatchWebSocket(matchId, since=0)
├── Automatically connects/disconnects
├── Handles all events
├── Tracks last sequence
└── Manages connection lifecycle
```

### Real-Time Components

**MatchDetailsPage:**
1. Fetch initial match data via REST API
2. Connect to WebSocket with match ID and last seq
3. Receive replay of missed deliveries
4. Update UI with each new ball
5. Automatically reconnect on disconnect

**ConnectionStatus Component:**
- Displays connection state: connected, connecting, reconnecting, offline, error
- Visual indicators (green, yellow, red)
- Shows live/offline status

**LiveIndicator Component:**
- Pulsing "Live" badge when connected and receiving updates

### Automatic Reconnection

**Features:**
- Exponential backoff: 1s, 2s, 4s, 8s, 16s, 30s (max)
- Reconnect on network online event
- Reconnect on page visibility change
- Reconnect from last received sequence
- Max 10 reconnection attempts before error

## Backend Architecture

### Folder Structure (Phase 3)
```
backend/
├── prisma/
│   ├── schema.prisma      Database schema (updated for Phase 3)
│   ├── migrations/        Prisma migrations
│   └── seed.js            Seed data script
├── src/
│   ├── config/            Configuration
│   │   └── env.js
│   ├── controllers/       Request handlers
│   │   ├── authController.js
│   │   └── matchController.js
│   ├── middleware/        Express middleware
│   │   ├── authMiddleware.js
│   │   ├── errorHandler.js
│   │   └── rateLimiter.js
│   ├── routes/            API routes
│   │   ├── authRoutes.js
│   │   ├── matchRoutes.js
│   │   └── adminRoutes.js
│   ├── modules/           Feature modules
│   │   ├── scoring/       Cricket scoring (Phase 2)
│   │   ├── simulator/     Match simulator (Phase 2)
│   │   └── realtime/      WebSocket real-time (Phase 3) ✓ NEW
│   │       ├── websocketServer.js
│   │       ├── connectionManager.js
│   │       ├── matchBroadcaster.js
│   │       ├── replayService.js
│   │       ├── websocketValidator.js
│   │       ├── websocketAuth.js
│   │       └── index.js
│   ├── services/          Business logic
│   │   ├── authService.js
│   │   └── scoringService.js (now broadcasts to WebSocket)
│   ├── validators/        Zod schemas
│   │   ├── authValidator.js
│   │   └── matchValidator.js
│   ├── utils/             Utilities
│   │   ├── jwt.js
│   │   └── errors.js
│   ├── app.js             Express app setup
│   └── server.js          Server startup (now initializes WebSocket)
├── tests/
│   ├── scoring.test.js    (14 tests)
│   ├── simulator.test.js  (10 tests)
│   └── websocket.test.js  (39 tests) ✓ NEW
├── .env.example
├── .eslintrc.json
├── package.json
└── nodemon.json
```

### Request Processing Pipeline (Updated)

```
Delivery Flow (Original REST Path)
  Request → Router → Middleware → Controller → ScoringService
    ↓
  Database Persistence (Atomic Transaction)
    ↓
  After Commit: WebSocket Broadcast
    ↓
  ConnectedClients receive ball immediately

Real-Time Update Flow (WebSocket)
  Client Connects → Validation → Race-Safe Replay
    ↓
  Client receives all missed deliveries (from DB)
    ↓
  Client receives live deliveries as they arrive
    ↓
  Automatic reconnection on disconnect
```

## Deployment Architecture

### Single-Instance (Current)

For Phase 3, the system is designed for single-instance deployment:
- All WebSocket clients connect to single backend
- All deliveries broadcast through single instance
- No cross-instance synchronization needed

**Scaling to Multiple Instances:**
In Phase 4+, for multi-instance deployment:
- Each instance manages its own WebSocket clients
- Redis pub/sub for cross-instance broadcasting
- Session affinity (clients stick to same instance)
- Shared database ensures consistency

### Environment Configuration

**Backend .env**
```
DATABASE_URL=postgresql://...
JWT_SECRET=your-secret-key (32+ chars)
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173 (or production frontend URL)
PORT=5000
NODE_ENV=development
```

**Frontend .env.local**
```
VITE_API_BASE_URL=http://localhost:5000
```

WebSocket URL is derived automatically:
- Local: `ws://localhost:5000/ws`
- Production: `wss://your-domain.com/ws`

## Security Considerations

### Authentication
- WebSocket connections inherit HTTP auth context
- JWT token validated on connection
- Match ID verified against user permissions

### Input Validation
- Connection parameters (matchId, since) validated
- Message size limits enforced (100 KB max)
- SQL injection prevented by Prisma ORM

### Error Handling
- Internal errors NOT exposed to clients
- Sanitized error messages only
- Database errors logged server-side

### Rate Limiting
- Applies to REST endpoints
- WebSocket heartbeat for dead connection cleanup
- Connection limits per match

### Data Integrity
- Atomic transactions for delivery persistence
- Sequence numbers prevent duplicate broadcasts
- Database remains source of truth

## Performance Optimization

### Frontend
- Vite code splitting for lazy routing
- WebSocket reduces polling overhead (from 2s to real-time)
- Automatic reconnection reduces data loss
- Efficient React re-renders with sequence tracking

### Backend
- Connection manager O(n) where n = connected clients per match
- Replay queries indexed on (matchId, seq) for O(log n) retrieval
- Heartbeat cleanup prevents memory leaks
- Event buffering prevents race conditions

### Database
- Indexes on Ball table: (matchId, seq), (matchId), (inningsId)
- Transactions ensure atomicity
- Connection pooling (via Neon)

### Network
- WebSocket reduces HTTP overhead (no headers per message)
- Binary frames potential in Phase 4 for further optimization
- Compression via negotiation

## Monitoring & Logging

### WebSocket Metrics
- Active connections per match
- Broadcast latency
- Replay duration
- Reconnection success rate

### Error Tracking
- Connection failures
- Replay errors
- Broadcast errors
- Database transaction failures

## Future Enhancements (Phase 4+)

### Scaling
- Redis pub/sub for multi-instance broadcast
- Session affinity for client routing
- Load balancing across backend instances

### Features
- Groq AI commentary via WebSocket
- Live predictions with real-time updates
- Chat messages via WebSocket
- Notifications & alerts

### Protocol
- Binary frames for reduced bandwidth
- Message compression
- Differential updates (only changed fields)
- Event streaming with backpressure

### Monitoring
- Grafana dashboards for real-time metrics
- Prometheus metrics export
- Performance profiling
- Error aggregation



## System Overview

Krikbuzz Live is a premium real-time cricket prediction and commentary platform built with modern web technologies.

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    USER BROWSER                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  React 18 Application (Vite)                        │   │
│  │  - Premium Dark UI (Tailwind CSS)                   │   │
│  │  - Client-Side Routing (React Router)               │   │
│  │  - Global Auth Context                              │   │
│  │  - Responsive Mobile-First Design                   │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────┬──────────────────────────────────────┘
                      │ HTTPS + JWT Token
                      │
┌─────────────────────▼──────────────────────────────────────┐
│                   BACKEND API                              │
│  ┌─────────────────────────────────────────────────────┐  │
│  │  Express.js Server (Node.js 22)                     │  │
│  │  - REST API Endpoints                               │  │
│  │  - JWT Authentication Middleware                    │  │
│  │  - Role-Based Authorization                         │  │
│  │  - Helmet Security Headers                          │  │
│  │  - Rate Limiting                                    │  │
│  │  - Centralized Error Handling                       │  │
│  └─────────────────────────────────────────────────────┘  │
│  ┌─────────────────────────────────────────────────────┐  │
│  │  Prisma ORM                                         │  │
│  │  - Type-Safe Database Access                        │  │
│  │  - Automated Migrations                             │  │
│  │  - Query Builder                                    │  │
│  └─────────────────────────────────────────────────────┘  │
└─────────────────────┬──────────────────────────────────────┘
                      │ SQL Protocol
                      │
┌─────────────────────▼──────────────────────────────────────┐
│                   POSTGRESQL DATABASE                      │
│  - User Accounts & Roles                                  │
│  - Matches & Innings                                      │
│  - Ball-by-Ball Data                                      │
│  - Predictions & Commentary                               │
│  - Live Chat Messages                                     │
│  - Match Events                                           │
└──────────────────────────────────────────────────────────┘
```

## Technology Stack

### Frontend
| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Build** | Vite | Fast dev server & optimized builds |
| **Framework** | React 18 | UI components & state management |
| **Styling** | Tailwind CSS | Premium dark sports UI |
| **Routing** | React Router v6 | Client-side navigation |
| **HTTP** | Axios | API communication |
| **State** | React Context | Global authentication |
| **Icons** | Lucide React | Premium icon set |
| **Language** | JavaScript ES6+ | Modern syntax |

### Backend
| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Runtime** | Node.js 22 | JavaScript runtime |
| **Framework** | Express.js | REST API & middleware |
| **Database** | PostgreSQL | Relational data storage |
| **ORM** | Prisma | Type-safe DB access |
| **Auth** | JWT (jsonwebtoken) | Stateless token auth |
| **Hashing** | bcryptjs | Secure password storage |
| **Validation** | Zod | Request schema validation |
| **Security** | Helmet | HTTP security headers |
| **Limits** | express-rate-limit | DDoS protection |
| **Language** | JavaScript ES6+ | Modern syntax |

## Data Model

### Entity Relationship Diagram

```
User (1) ──────────── (N) Match
  │                      │
  ├── (N) Prediction     ├── (N) Innings
  ├── (N) ChatMessage    │      └── (N) Ball
  └── (N) Commentary     ├── (N) Commentary
                         └── (N) MatchEvent
```

### Core Models

#### User
```
id: UUID (Primary Key)
email: String (Unique)
password: String (hashed)
name: String
role: Enum (fan | admin)
createdAt: DateTime
updatedAt: DateTime
```

**Relations:**
- One-to-Many: Predictions
- One-to-Many: ChatMessages
- One-to-Many: Commentary (if admin)

#### Match
```
id: UUID (Primary Key)
title: String
team1: String
team2: String
venue: String
status: Enum (scheduled | live | completed)
startTime: DateTime
createdAt: DateTime
updatedAt: DateTime
```

**Relations:**
- One-to-Many: Innings
- One-to-Many: Predictions
- One-to-Many: Commentary
- One-to-Many: MatchEvents

#### Innings
```
id: UUID (Primary Key)
matchId: UUID (Foreign Key)
inningsNumber: Int (1 or 2)
team: String
overs: Int
wickets: Int
runs: Int
status: Enum (ongoing | completed)
createdAt: DateTime
updatedAt: DateTime
```

**Relations:**
- Many-to-One: Match
- One-to-Many: Balls

#### Ball
```
id: UUID (Primary Key)
inningsId: UUID (Foreign Key)
ballNumber: Int
runs: Int
isWicket: Boolean
batsmanName: String
bowlerName: String
createdAt: DateTime
updatedAt: DateTime
```

**Relations:**
- Many-to-One: Innings

#### Prediction
```
id: UUID (Primary Key)
userId: UUID (Foreign Key)
matchId: UUID (Foreign Key)
prediction: String
confidence: Int (0-100)
result: Enum (pending | correct | incorrect) | null
createdAt: DateTime
updatedAt: DateTime
```

**Relations:**
- Many-to-One: User
- Many-to-One: Match

#### ChatMessage
```
id: UUID (Primary Key)
userId: UUID (Foreign Key)
matchId: UUID (Foreign Key)
message: String
createdAt: DateTime
updatedAt: DateTime
```

**Relations:**
- Many-to-One: User
- Many-to-One: Match

#### Commentary
```
id: UUID (Primary Key)
matchId: UUID (Foreign Key)
userId: UUID (Foreign Key) [admin only]
text: String
ballNumber: Int (optional)
createdAt: DateTime
updatedAt: DateTime
```

**Relations:**
- Many-to-One: Match
- Many-to-One: User (admin)

#### MatchEvent
```
id: UUID (Primary Key)
matchId: UUID (Foreign Key)
eventType: Enum (wicket | boundary | milestone)
description: String
ballNumber: Int
createdAt: DateTime
updatedAt: DateTime
```

**Relations:**
- Many-to-One: Match

## Authentication & Authorization

### Authentication Flow

1. **Signup**
   - User provides email + password
   - Backend hashes password with bcrypt (salt rounds: 10)
   - User record created with role: "fan"
   - JWT token issued

2. **Login**
   - User provides email + password
   - Backend retrieves user, compares hashed password
   - JWT token issued (expires 7 days)
   - Token includes: userId, email, role

3. **Protected Requests**
   - Frontend includes token in `Authorization: Bearer <token>` header
   - Backend middleware validates JWT signature
   - Extracts user info from token payload
   - Attaches user to request object

### Authorization

**Role-Based Access Control (RBAC):**

| Endpoint | Fan | Admin | Public |
|----------|-----|-------|--------|
| POST /signup | ✓ | ✓ | ✓ |
| POST /login | ✓ | ✓ | ✓ |
| GET /me | ✓ | ✓ | ✗ |
| GET /admin/check | ✗ | ✓ | ✗ |
| POST /predictions | ✓ | ✓ | ✗ |
| GET /matches | ✓ | ✓ | ✗ |
| POST /commentary | ✗ | ✓ | ✗ |

## Frontend Architecture

### Folder Structure
```
frontend/
├── public/                 Static assets
├── src/
│   ├── assets/            Images, fonts
│   ├── components/        Reusable React components
│   │   ├── Navbar.jsx
│   │   ├── AuthForm.jsx
│   │   ├── MatchCard.jsx
│   │   └── ...
│   ├── pages/             Route pages
│   │   ├── LandingPage.jsx
│   │   ├── LoginPage.jsx
│   │   ├── SignupPage.jsx
│   │   ├── DashboardPage.jsx
│   │   ├── ProfilePage.jsx
│   │   └── NotFoundPage.jsx
│   ├── context/           Global state
│   │   └── AuthContext.jsx
│   ├── hooks/             Custom React hooks
│   │   ├── useAuth.js
│   │   └── useApi.js
│   ├── services/          API client functions
│   │   └── api.js
│   ├── routes/            Route definitions
│   │   └── ProtectedRoute.jsx
│   ├── utils/             Utility functions
│   │   ├── validators.js
│   │   └── formatters.js
│   ├── App.jsx            Root component
│   └── main.jsx           Entry point
├── .env.example
├── .eslintrc.json
├── package.json
├── vite.config.js
└── tailwind.config.js
```

### Key Components

**AuthContext**: Global auth state
- `user`: Current user object (null if not authenticated)
- `isLoading`: Auth check in progress
- `login()`: Sets user & token
- `logout()`: Clears auth state
- `signup()`: Creates user account

**ProtectedRoute**: Wrapper for authenticated routes
- Redirects to login if not authenticated
- Shows loading while auth check pending

**Axios Instance**: Pre-configured API client
- Automatically includes JWT token in headers
- Sets base URL from environment variable
- Handles common error responses

## Backend Architecture

### Folder Structure
```
backend/
├── prisma/
│   ├── schema.prisma      Database schema
│   ├── migrations/        Prisma migrations
│   └── seed.js            Seed data script
├── src/
│   ├── config/            Configuration
│   │   └── env.js
│   ├── controllers/       Request handlers
│   │   ├── authController.js
│   │   └── matchController.js
│   ├── middleware/        Express middleware
│   │   ├── authMiddleware.js
│   │   ├── errorHandler.js
│   │   └── rateLimiter.js
│   ├── routes/            API routes
│   │   ├── authRoutes.js
│   │   ├── matchRoutes.js
│   │   └── adminRoutes.js
│   ├── services/          Business logic
│   │   ├── authService.js
│   │   └── matchService.js
│   ├── validators/        Zod schemas
│   │   ├── authValidator.js
│   │   └── matchValidator.js
│   ├── utils/             Utilities
│   │   ├── jwt.js
│   │   └── errors.js
│   ├── app.js             Express app setup
│   └── server.js          Server startup
├── tests/
├── .env.example
├── .eslintrc.json
├── package.json
└── nodemon.json
```

### Request Processing Pipeline

```
Request
   │
   ├─► Express Router matches route
   │
   ├─► Middleware executes in order:
   │   ├─► Helmet (security headers)
   │   ├─► CORS middleware
   │   ├─► Rate limiter
   │   └─► Auth middleware (if protected)
   │
   ├─► Zod validator (request body/params)
   │
   ├─► Controller receives validated data
   │   └─► Calls service(s)
   │
   ├─► Service performs business logic
   │   └─► Calls Prisma for DB access
   │
   ├─► Controller formats response
   │
   └─► Error handler (if any errors)
        └─► Returns standardized error response
```

### Error Handling

Centralized error handler catches all errors:

```javascript
{
  success: false,
  message: "User-friendly message",
  error: "error-code",
  statusCode: 400
}
```

## Security Considerations

### Password Security
- Passwords hashed with bcryptjs (salt rounds: 10)
- Never return password in API responses
- Minimum 6 characters in validation

### JWT Tokens
- Secret: minimum 32 characters (from .env)
- Expiration: 7 days
- Stored in httpOnly cookies (frontend handles locally)
- Included in `Authorization: Bearer` header

### CORS
- Frontend URL whitelisted in CORS config
- Prevents cross-origin abuse

### Rate Limiting
- 15 requests per 15 minutes per IP
- Prevents brute-force attacks

### Request Validation
- All input validated with Zod before processing
- Prevents injection attacks
- Provides clear error messages

### Security Headers
- Helmet middleware adds HTTP security headers
- Prevents XSS, clickjacking, etc.

## Deployment Strategy

### Frontend (Vercel)
- Push to `frontend/` triggers Vercel deployment
- Automatic builds on `main` branch
- Environment: `VITE_API_BASE_URL=https://api.krikbuzz-live.com`

### Backend (Render)
- Push to `backend/` triggers Render deployment
- Automatic builds on `main` branch
- Environment: `DATABASE_URL=<Neon PostgreSQL URL>`

### Database (Neon)
- PostgreSQL 14 managed service
- Automatic backups
- Connection pooling support

## Performance Optimization

- **Frontend**: Vite code splitting, lazy routing
- **Backend**: Database indexing, query optimization
- **Database**: Indexes on frequently queried fields (userId, matchId)

## Future Considerations (Phase 2+)

- WebSocket for real-time updates
- Groq AI for commentary generation
- Real-time ball predictions via WebSocket
- Live chat with message filtering
- Admin dashboard with analytics
- Match statistics and historical data
