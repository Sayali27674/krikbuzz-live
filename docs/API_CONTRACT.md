# Krikbuzz Live – API Contract (Phase 1)

Complete REST API specification for all Phase 1 endpoints.

## Base URL

```
http://localhost:5000/api
```

## Authentication

All protected endpoints require a JWT token in the `Authorization` header:

```
Authorization: Bearer <token>
```

Tokens expire after 7 days.

---

## Public Endpoints

### GET /health

**Description**: Health check endpoint to verify server is running.

**Method**: GET  
**Authentication**: Not required  
**Rate Limit**: 15 requests per 15 minutes per IP

**Response** (200 OK):
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2026-12-21T13:48:00.000Z"
}
```

---

## Authentication Endpoints

### POST /auth/signup

**Description**: Create a new user account. Users are created with the "FAN" role by default.

**Method**: POST  
**Authentication**: Not required  
**Rate Limit**: 5 requests per 15 minutes per IP (auth limiter)

**Request Body**:
```json
{
  "email": "user@example.com",
  "password": "securePassword123",
  "name": "John Doe"
}
```

**Validation Rules**:
- `email`: Valid email format, unique in database
- `password`: Minimum 6 characters
- `name`: Minimum 2 characters

**Response** (201 Created):
```json
{
  "success": true,
  "message": "Signup successful",
  "data": {
    "user": {
      "id": "cm1234567890abcdef",
      "email": "user@example.com",
      "name": "John Doe",
      "role": "FAN"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Error Responses**:

```json
{
  "success": false,
  "message": "Email already registered",
  "error": "EMAIL_EXISTS",
  "statusCode": 409
}
```

```json
{
  "success": false,
  "message": "Validation error",
  "error": "VALIDATION_ERROR",
  "statusCode": 400,
  "details": [
    {
      "code": "too_small",
      "minimum": 6,
      "type": "string",
      "path": ["password"],
      "message": "Password must be at least 6 characters"
    }
  ]
}
```

---

### POST /auth/login

**Description**: Authenticate a user and receive a JWT token.

**Method**: POST  
**Authentication**: Not required  
**Rate Limit**: 5 requests per 15 minutes per IP (auth limiter)

**Request Body**:
```json
{
  "email": "user@example.com",
  "password": "securePassword123"
}
```

**Validation Rules**:
- `email`: Valid email format
- `password`: Required

**Response** (200 OK):
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "cm1234567890abcdef",
      "email": "user@example.com",
      "name": "John Doe",
      "role": "FAN"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Error Response**:
```json
{
  "success": false,
  "message": "Invalid email or password",
  "error": "INVALID_CREDENTIALS",
  "statusCode": 401
}
```

---

## Protected Endpoints

### GET /auth/me

**Description**: Get the current authenticated user's profile information.

**Method**: GET  
**Authentication**: Required (Bearer token)  
**Rate Limit**: 15 requests per 15 minutes per IP

**Headers**:
```
Authorization: Bearer <token>
```

**Response** (200 OK):
```json
{
  "success": true,
  "message": "User fetched successfully",
  "data": {
    "id": "cm1234567890abcdef",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "FAN",
    "createdAt": "2026-12-21T10:00:00.000Z"
  }
}
```

**Error Responses**:

```json
{
  "success": false,
  "message": "Missing or invalid authorization header",
  "error": "UNAUTHORIZED",
  "statusCode": 401
}
```

```json
{
  "success": false,
  "message": "User not found",
  "error": "USER_NOT_FOUND",
  "statusCode": 404
}
```

---

### GET /auth/admin/check

**Description**: Check if the current user has admin privileges.

**Method**: GET  
**Authentication**: Required (Bearer token)  
**Authorization**: Admin role only  
**Rate Limit**: 15 requests per 15 minutes per IP

**Headers**:
```
Authorization: Bearer <token>
```

**Response** (200 OK):
```json
{
  "success": true,
  "message": "Admin check completed",
  "data": {
    "isAdmin": true
  }
}
```

**Error Responses**:

```json
{
  "success": false,
  "message": "Missing or invalid authorization header",
  "error": "UNAUTHORIZED",
  "statusCode": 401
}
```

```json
{
  "success": false,
  "message": "Admin access required",
  "error": "FORBIDDEN",
  "statusCode": 403
}
```

---

## Error Handling

All errors follow a standard response format:

```json
{
  "success": false,
  "message": "User-friendly error message",
  "error": "ERROR_CODE",
  "statusCode": 400
}
```

### Common Error Codes

| Code | Status | Meaning |
|------|--------|---------|
| `UNAUTHORIZED` | 401 | Missing or invalid authentication token |
| `FORBIDDEN` | 403 | Insufficient permissions for the requested action |
| `NOT_FOUND` | 404 | Requested resource does not exist |
| `VALIDATION_ERROR` | 400 | Request body failed validation |
| `INVALID_CREDENTIALS` | 401 | Email or password is incorrect |
| `EMAIL_EXISTS` | 409 | Email is already registered |
| `USER_NOT_FOUND` | 404 | User record does not exist |
| `INTERNAL_ERROR` | 500 | Server error |

---

## Token Structure

The JWT token includes the following claims:

```json
{
  "userId": "cm1234567890abcdef",
  "email": "user@example.com",
  "role": "FAN",
  "iat": 1234567890,
  "exp": 1235172690
}
```

**Fields**:
- `userId`: Unique user identifier
- `email`: User's email address
- `role`: User's role (FAN or ADMIN)
- `iat`: Token issued at (Unix timestamp)
- `exp`: Token expiration time (Unix timestamp)

---

## Rate Limiting

The API implements rate limiting to prevent abuse:

| Endpoint | Limit | Window |
|----------|-------|--------|
| Most endpoints | 15 requests | 15 minutes per IP |
| Auth endpoints | 5 requests | 15 minutes per IP |

When rate limited, the response is:

```json
{
  "statusCode": 429,
  "message": "Too many requests from this IP, please try again later."
}
```

---

## Security Headers

All responses include Helmet security headers:

```
Strict-Transport-Security: max-age=15552000; includeSubDomains
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
```

---

## CORS

Frontend URL is whitelisted in CORS configuration:

```
Access-Control-Allow-Origin: http://localhost:5173
Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS
Access-Control-Allow-Headers: Content-Type, Authorization
Access-Control-Allow-Credentials: true
```

---

## Phase 2 Endpoints (Coming Soon)

The following endpoints will be implemented in Phase 2:

- `GET /matches` – List all cricket matches
- `POST /predictions` – Create a prediction
- `GET /predictions` – User's predictions
- `GET /matches/:id/chat` – Live chat messages
- `POST /commentary` – Add commentary (admin only)
- `GET /admin/dashboard` – Admin analytics

---
