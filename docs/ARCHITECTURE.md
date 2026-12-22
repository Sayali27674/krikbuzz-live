# Krikbuzz Live – Architecture Design (Phase 1)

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
