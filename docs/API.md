# Chill Panda Backend API Documentation

## Base URL
```
Development: http://localhost:3000/api
Production: https://api.chillpanda.com/api
```

## Authentication

### JWT Token Authentication
All protected endpoints require a valid JWT access token in the Authorization header:

```http
Authorization: Bearer <access_token>
```

### Token Lifecycle
- **Access Token**: Short-lived (1 hour) for API access
- **Refresh Token**: Long-lived (30 days) for token renewal

---

## Authentication Endpoints

### Register User
Creates a new user account with initial wallet.

```http
POST /api/auth/register
```

**Request Body:**
```json
{
  "email": "player@example.com",
  "username": "player1",
  "password": "securepassword123",
  "phone": "+1234567890"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "player@example.com",
      "username": "player1",
      "phone": "+1234567890",
      "kycStatus": "PENDING",
      "isActive": true,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "wallet": {
        "chillBalance": "0",
        "bambooBalance": "0",
        "stakedChill": "0",
        "creditScore": 0
      }
    },
    "tokens": {
      "accessToken": "jwt_access_token",
      "refreshToken": "jwt_refresh_token"
    }
  },
  "message": "User registered successfully"
}
```

### Login User
Authenticates user credentials and returns tokens.

```http
POST /api/auth/login
```

**Request Body:**
```json
{
  "email": "player@example.com",
  "password": "securepassword123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "player@example.com",
      "username": "player1",
      "kycStatus": "VERIFIED",
      "isActive": true,
      "wallet": {
        "chillBalance": "1000",
        "bambooBalance": "500",
        "stakedChill": "200",
        "creditScore": 750
      }
    },
    "tokens": {
      "accessToken": "jwt_access_token",
      "refreshToken": "jwt_refresh_token"
    }
  },
  "message": "Login successful"
}
```

### Refresh Tokens
Generates new access and refresh tokens using valid refresh token.

```http
POST /api/auth/refresh
```

**Request Body:**
```json
{
  "refreshToken": "valid_refresh_token"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "accessToken": "new_jwt_access_token",
    "refreshToken": "new_jwt_refresh_token"
  },
  "message": "Tokens refreshed successfully"
}
```

### Get Profile
Retrieves current user profile information.

```http
GET /api/auth/profile
```

**Headers:**
```http
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "player@example.com",
    "username": "player1",
    "phone": "+1234567890",
    "kycStatus": "VERIFIED",
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "wallet": {
      "chillBalance": "1000",
      "bambooBalance": "500",
      "stakedChill": "200",
      "creditScore": 750
    }
  }
}
```

### Update Profile
Updates user profile information.

```http
PUT /api/auth/profile
```

**Headers:**
```http
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "username": "newusername",
  "phone": "+1234567890"
}
```

### Change Password
Changes user password. Requires current password verification.

```http
POST /api/auth/change-password
```

**Headers:**
```http
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "currentPassword": "oldpassword123",
  "newPassword": "newpassword456"
}
```

### Logout
Invalidates current user session.

```http
POST /api/auth/logout
```

**Headers:**
```http
Authorization: Bearer <access_token>
```

### Logout All Devices
Invalidates all user sessions across devices.

```http
POST /api/auth/logout-all
```

### Get User Statistics
Retrieves user gaming and transaction statistics.

```http
GET /api/auth/stats
```

**Response:**
```json
{
  "success": true,
  "data": {
    "totalGamesPlayed": 25,
    "totalGamesWon": 15,
    "winRate": 60.00,
    "totalStaked": 5000,
    "totalEarned": 7500
  }
}
```

### Check Email Availability
Checks if email address is available for registration.

```http
GET /api/auth/check-email?email=test@example.com
```

**Response:**
```json
{
  "success": true,
  "data": {
    "available": true
  }
}
```

### Check Username Availability
Checks if username is available for registration.

```http
GET /api/auth/check-username?username=player1
```

---

## Wallet Management Endpoints

### Get Wallet Balance
Retrieves current wallet balances and credit score.

```http
GET /api/wallet/balance
```

**Headers:**
```http
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "chillBalance": "1000.50",
    "bambooBalance": "250.25",
    "stakedChill": "500.00",
    "creditScore": 750
  }
}
```

### Purchase Tokens
Purchases CHILL or BAMBOO tokens (mock implementation for development).

```http
POST /api/wallet/purchase
```

**Headers:**
```http
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "amount": 100,
  "tokenType": "CHILL"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "chillBalance": "1100.50",
    "bambooBalance": "250.25",
    "stakedChill": "500.00",
    "creditScore": 750
  },
  "message": "Successfully purchased 100 CHILL tokens"
}
```

### Stake Tokens
Stakes CHILL tokens to improve credit score and loan eligibility.

```http
POST /api/wallet/stake
```

**Request Body:**
```json
{
  "amount": 200
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "chillBalance": "900.50",
    "bambooBalance": "250.25",
    "stakedChill": "700.00",
    "creditScore": 752
  },
  "message": "Successfully staked 200 CHILL tokens"
}
```

### Unstake Tokens
Unstakes previously staked CHILL tokens.

```http
POST /api/wallet/unstake
```

**Request Body:**
```json
{
  "amount": 100
}
```

### Transfer Tokens
Transfers tokens to another user.

```http
POST /api/wallet/transfer
```

**Request Body:**
```json
{
  "toUserId": "recipient-uuid",
  "amount": 50,
  "tokenType": "CHILL"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "senderBalance": {
      "chillBalance": "950.50",
      "bambooBalance": "250.25",
      "stakedChill": "700.00",
      "creditScore": 752
    },
    "recipientBalance": {
      "chillBalance": "150.00",
      "bambooBalance": "100.00",
      "stakedChill": "50.00",
      "creditScore": 680
    }
  },
  "message": "Successfully transferred 50 CHILL tokens"
}
```

### Get Transaction History
Retrieves paginated transaction history with optional filters.

```http
GET /api/wallet/transactions
```

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `type` (optional): Filter by transaction type
- `startDate` (optional): Start date filter (ISO format)
- `endDate` (optional): End date filter (ISO format)

**Example:**
```http
GET /api/wallet/transactions?page=1&limit=20&type=GAME_WIN&startDate=2024-01-01T00:00:00.000Z
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "type": "GAME_WIN",
      "amountChill": "100.00",
      "amountBamboo": "0.00",
      "description": "Won chess game against player2",
      "createdAt": "2024-01-15T10:30:00.000Z",
      "game": {
        "id": "game-uuid",
        "type": "CHESS"
      }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 50,
    "totalPages": 3
  }
}
```

### Get Transaction Statistics
Retrieves user transaction statistics and summaries.

```http
GET /api/wallet/transactions/stats
```

**Response:**
```json
{
  "success": true,
  "data": {
    "totalTransactions": 45,
    "totalChillFlow": "5000.00",
    "totalBambooFlow": "1500.00",
    "transactionsByType": [
      {
        "type": "GAME_WIN",
        "count": 15,
        "totalChill": "3000.00",
        "totalBamboo": "0.00"
      },
      {
        "type": "TOKEN_PURCHASE",
        "count": 5,
        "totalChill": "2000.00",
        "totalBamboo": "1500.00"
      }
    ]
  }
}
```

### Get Single Transaction
Retrieves details of a specific transaction.

```http
GET /api/wallet/transactions/:id
```

### Get Token Statistics
Retrieves platform-wide token statistics.

```http
GET /api/wallet/stats
```

**Response:**
```json
{
  "success": true,
  "data": {
    "totalChill": "1000000.00",
    "totalBamboo": "500000.00",
    "totalStaked": "200000.00",
    "totalUsers": 1250
  }
}
```

### Get Top Token Holders
Retrieves leaderboard of top token holders.

```http
GET /api/wallet/top-holders?tokenType=CHILL&limit=10
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "userId": "uuid",
      "username": "topplayer",
      "balance": "50000.00"
    }
  ]
}
```

### Get Daily Transaction Statistics
Retrieves daily transaction volume and counts.

```http
GET /api/wallet/daily-stats?days=30
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "date": "2024-01-15",
      "totalTransactions": 125,
      "totalChillVolume": "15000.00",
      "totalBambooVolume": "5000.00"
    }
  ]
}
```

---

## Error Handling

### Error Response Format
All API errors follow this consistent format:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable error message",
    "details": {
      "field": "Specific field information if applicable"
    }
  }
}
```

### Common Error Codes

| Code | Status | Description |
|------|--------|-------------|
| `VALIDATION_ERROR` | 400 | Request validation failed |
| `UNAUTHORIZED` | 401 | Authentication required |
| `TOKEN_EXPIRED` | 401 | Access token has expired |
| `FORBIDDEN` | 403 | Insufficient permissions |
| `NOT_FOUND` | 404 | Resource not found |
| `EMAIL_EXISTS` | 409 | Email already registered |
| `USERNAME_EXISTS` | 409 | Username already taken |
| `INSUFFICIENT_BALANCE` | 400 | Insufficient token balance |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests |
| `INTERNAL_SERVER_ERROR` | 500 | Server error |

### Validation Error Example
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "email",
        "message": "Invalid email format"
      },
      {
        "field": "password",
        "message": "Password must be at least 8 characters"
      }
    ]
  }
}
```

---

## Rate Limiting

The API implements rate limiting to prevent abuse:

- **Limit**: 100 requests per 15 minutes per IP address
- **Headers**: Rate limit information in response headers
- **Response**: 429 status when limit exceeded

**Rate Limit Headers:**
```http
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1642689600
```

---

## Pagination

List endpoints support pagination with these query parameters:

- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10, max: 100)

**Paginated Response Format:**
```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "totalPages": 10
  }
}
```

---

## Development & Testing

### Postman Collection
A Postman collection is available for API testing:
1. Import the collection from `/docs/postman/`
2. Set environment variables for base URL and tokens
3. Use the authentication flow to get tokens

### Example cURL Commands

**Register User:**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "username": "testuser",
    "password": "password123"
  }'
```

**Get Balance:**
```bash
curl -X GET http://localhost:3000/api/wallet/balance \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Purchase Tokens:**
```bash
curl -X POST http://localhost:3000/api/wallet/purchase \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "amount": 100,
    "tokenType": "CHILL"
  }'
```

---

For more detailed information, see the main [README.md](../README.md) file.