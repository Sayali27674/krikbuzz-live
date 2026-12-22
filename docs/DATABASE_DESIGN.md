# Krikbuzz Live – Database Design (Phase 1)

Complete database schema design for PostgreSQL with Prisma ORM.

## Overview

The Krikbuzz Live database uses PostgreSQL with Prisma ORM for type-safe database access. All models include appropriate indexes and constraints for optimal performance and data integrity.

## Entity Relationship Diagram (ERD)

```
┌─────────────┐
│    User     │
│ (id, email) │
└──────┬──────┘
       │ 1
       ├─────────────────────┬─────────────────────┐
       │                     │                     │ N
       │ N                   │ N                   │
    Prediction          ChatMessage          Commentary
    (matchId)           (matchId)             (matchId)
       │                     │                     │
       └─────────────────────┴─────────────────────┘
              │
              │ N
         ┌────▼────┐
         │  Match  │
         │ (id)    │
         └────┬────┘
              │ 1
              │
         ┌────▼─────┐
         │  Innings  │
         │ (matchId) │
         └────┬──────┘
              │ 1
              │
         ┌────▼──┐
         │ Ball  │
         │       │
         └───────┘
         
       MatchEvent (matchId)
```

## Schema Definition

### User Model

Represents user accounts with authentication and role-based access control.

```prisma
model User {
  id        String   @id @default(cuid())
  email     String   @unique
  password  String   // bcrypt hashed
  name      String
  role      UserRole @default(FAN)
  
  predictions  Prediction[]
  chatMessages ChatMessage[]
  commentary   Commentary[]
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([email])
  @@index([role])
}

enum UserRole {
  FAN
  ADMIN
}
```

**Constraints**:
- `email`: Unique, indexed for fast lookups
- `password`: Never returned in API responses
- `role`: Default is FAN; ADMIN role cannot be assigned via signup
- `@@index([email])`: Speeds up login queries
- `@@index([role])`: Enables role-based filtering

**Sample Data**:
```
id: "cm1234567890abcdef"
email: "john@example.com"
password: "$2a$10$..." (bcrypt hashed)
name: "John Doe"
role: "FAN"
createdAt: 2026-12-21T10:00:00Z
updatedAt: 2026-12-21T10:00:00Z
```

---

### Match Model

Represents cricket matches with status tracking.

```prisma
model Match {
  id        String   @id @default(cuid())
  title     String
  team1     String
  team2     String
  venue     String
  status    MatchStatus @default(SCHEDULED)
  startTime DateTime
  
  innings    Innings[]
  predictions Prediction[]
  chatMessages ChatMessage[]
  commentary  Commentary[]
  matchEvents MatchEvent[]
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([status])
  @@index([startTime])
}

enum MatchStatus {
  SCHEDULED
  LIVE
  COMPLETED
}
```

**Constraints**:
- `status`: Tracks match state (SCHEDULED → LIVE → COMPLETED)
- `startTime`: Indexed for sorting upcoming matches
- Cascading deletes: Deleting a match removes all related records

**Sample Data**:
```
id: "cm9876543210zyxwvut"
title: "India vs Australia - Test"
team1: "India"
team2: "Australia"
venue: "MCG, Melbourne"
status: "LIVE"
startTime: 2026-12-22T05:00:00Z
createdAt: 2026-12-21T12:00:00Z
updatedAt: 2026-12-21T13:30:00Z
```

---

### Innings Model

Represents each innings of a cricket match (up to 2 per match).

```prisma
model Innings {
  id             String   @id @default(cuid())
  matchId        String
  match          Match    @relation(fields: [matchId], references: [id], onDelete: Cascade)
  inningsNumber  Int      // 1 or 2
  team           String
  overs          Int      @default(0)
  wickets        Int      @default(0)
  runs           Int      @default(0)
  status         InningsStatus @default(ONGOING)
  
  balls          Ball[]
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([matchId, inningsNumber])
  @@index([matchId])
}

enum InningsStatus {
  ONGOING
  COMPLETED
}
```

**Constraints**:
- `@@unique([matchId, inningsNumber])`: Prevents duplicate innings for a match
- `matchId`: Foreign key with cascade delete
- `inningsNumber`: 1 for first innings, 2 for second

**Sample Data**:
```
id: "cm5555555555abcdef"
matchId: "cm9876543210zyxwvut"
inningsNumber: 1
team: "India"
overs: 50
wickets: 7
runs: 285
status: "COMPLETED"
```

---

### Ball Model

Represents ball-by-ball data for predictions and commentary.

```prisma
model Ball {
  id           String   @id @default(cuid())
  inningsId    String
  innings      Innings  @relation(fields: [inningsId], references: [id], onDelete: Cascade)
  ballNumber   Int
  runs         Int      @default(0)
  isWicket     Boolean  @default(false)
  batsmanName  String?
  bowlerName   String?
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([inningsId, ballNumber])
  @@index([inningsId])
}
```

**Constraints**:
- `@@unique([inningsId, ballNumber])`: Each ball is unique per innings
- `isWicket`: Boolean flag for wicket events
- `runs`: 0-6 runs (or 7+ for extras)

**Sample Data**:
```
id: "cm1111111111abcdef"
inningsId: "cm5555555555abcdef"
ballNumber: 42
runs: 4
isWicket: false
batsmanName: "Virat Kohli"
bowlerName: "Josh Hazlewood"
```

---

### Prediction Model

Represents user predictions on match outcomes.

```prisma
model Prediction {
  id         String   @id @default(cuid())
  userId     String
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  matchId    String
  match      Match    @relation(fields: [matchId], references: [id], onDelete: Cascade)
  prediction String   // User's prediction text
  confidence Int      @default(50) // 0-100
  result     PredictionResult?
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([userId, matchId])
  @@index([userId])
  @@index([matchId])
}

enum PredictionResult {
  CORRECT
  INCORRECT
}
```

**Constraints**:
- `@@unique([userId, matchId])`: One prediction per user per match
- `confidence`: 0-100 score (default 50)
- `result`: NULL until match is completed

**Sample Data**:
```
id: "cm3333333333abcdef"
userId: "cm1234567890abcdef"
matchId: "cm9876543210zyxwvut"
prediction: "India will win by 50 runs"
confidence: 85
result: null (until match completes)
```

---

### ChatMessage Model

Represents live chat messages during matches.

```prisma
model ChatMessage {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  matchId   String
  match     Match    @relation(fields: [matchId], references: [id], onDelete: Cascade)
  message   String
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([userId])
  @@index([matchId])
  @@index([createdAt])
}
```

**Constraints**:
- `createdAt`: Indexed for chronological sorting
- Messages are soft-linked to users (cascade delete if user is deleted)

**Sample Data**:
```
id: "cm2222222222abcdef"
userId: "cm1234567890abcdef"
matchId: "cm9876543210zyxwvut"
message: "What a catch! That was incredible!"
createdAt: 2026-12-22T05:30:45Z
```

---

### Commentary Model

Represents official match commentary added by admins.

```prisma
model Commentary {
  id        String   @id @default(cuid())
  matchId   String
  match     Match    @relation(fields: [matchId], references: [id], onDelete: Cascade)
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  text      String
  ballNumber Int?
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([matchId])
  @@index([userId])
  @@index([createdAt])
}
```

**Constraints**:
- `userId`: Only admins can create commentary
- `ballNumber`: Optional reference to specific ball

**Sample Data**:
```
id: "cm4444444444abcdef"
matchId: "cm9876543210zyxwvut"
userId: "cm9999999999admin"
text: "Incredible shot! Kohli drives it through covers!"
ballNumber: 42
```

---

### MatchEvent Model

Represents significant events (wickets, boundaries, milestones).

```prisma
model MatchEvent {
  id          String   @id @default(cuid())
  matchId     String
  match       Match    @relation(fields: [matchId], references: [id], onDelete: Cascade)
  eventType   EventType
  description String
  ballNumber  Int?
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([matchId])
  @@index([eventType])
}

enum EventType {
  WICKET
  BOUNDARY
  MILESTONE
  TIMEOUT
  REVIEW
}
```

**Sample Data**:
```
id: "cm6666666666abcdef"
matchId: "cm9876543210zyxwvut"
eventType: "WICKET"
description: "Virat Kohli caught by Smith off Hazlewood"
ballNumber: 42
```

---

## Indexes

Strategic indexes for query performance:

| Table | Column(s) | Purpose |
|-------|-----------|---------|
| User | email | Fast login lookups |
| User | role | Role-based filtering |
| Match | status | Filter by match state |
| Match | startTime | Sort upcoming matches |
| Innings | matchId | Find innings by match |
| Ball | inningsId | Find balls by innings |
| Prediction | userId | User's predictions |
| Prediction | matchId | Match predictions |
| ChatMessage | matchId | Live chat by match |
| ChatMessage | createdAt | Chronological sorting |
| Commentary | matchId | Match commentary |
| Commentary | createdAt | Recent commentary |
| MatchEvent | matchId | Match events |
| MatchEvent | eventType | Event filtering |

---

## Relationships Summary

| From | To | Type | Cascade |
|------|----|----|---------|
| User → Prediction | Many-to-One | userId | Delete |
| User → ChatMessage | Many-to-One | userId | Delete |
| User → Commentary | Many-to-One | userId | Delete |
| Match → Innings | One-to-Many | matchId | Delete |
| Match → Prediction | One-to-Many | matchId | Delete |
| Match → ChatMessage | One-to-Many | matchId | Delete |
| Match → Commentary | One-to-Many | matchId | Delete |
| Match → MatchEvent | One-to-Many | matchId | Delete |
| Innings → Ball | One-to-Many | inningsId | Delete |

---

## Migration Strategy

### Initial Migration (Phase 1)

The Prisma schema will generate a migration that creates all Phase 1 tables:

```bash
npm run migrate
```

This creates:
- `users` table with email/role indexes
- `matches` table with status/startTime indexes
- `innings` table with unique matchId+inningsNumber
- `balls` table with unique inningsId+ballNumber
- `predictions` table with unique userId+matchId
- `chat_messages` table
- `commentary` table
- `match_events` table
- All foreign key constraints and cascades

### Production Deployment

For production, use managed PostgreSQL (Neon):

```bash
npm run migrate:prod
```

This safely applies migrations to the production database.

---

## Performance Considerations

1. **Indexes**: Strategic indexes on frequently queried fields (email, matchId, userId)
2. **Cascading Deletes**: Maintain referential integrity without orphaned records
3. **Unique Constraints**: Prevent duplicate data (one prediction per user per match)
4. **Pagination**: Phase 2 will add limit/offset support for large datasets

---

## Seed Data (Optional)

The `prisma/seed.js` file (Phase 2) will populate development database with sample matches, users, and predictions.

---
