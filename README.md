# Chill Panda Backend

🐼 Backend for Chill Panda - A community gaming platform with token economy

## 🎯 Overview

Chill Panda is a comprehensive gaming platform that combines:
- **P2P Skill-based Games** (Chess, Card games like Hokm, Backgammon)
- **Interest-free Loan System** using token collateral
- **Group Buying Features**
- **Prediction Markets**
- **Dual Token System** (CHILL + BAMBOO tokens)

## 🏗️ Tech Stack

- **Runtime**: Node.js 18+
- **Language**: TypeScript (strict mode)
- **Framework**: Express.js
- **Database**: PostgreSQL 15 + Redis 7
- **ORM**: Prisma
- **Authentication**: JWT + bcrypt
- **Validation**: Zod
- **Testing**: Jest + Supertest
- **Linting**: ESLint + Prettier
- **Containerization**: Docker + docker-compose

## 📁 Project Structure

```
chill-panda-backend/
├── src/
│   ├── controllers/     # HTTP request handlers
│   ├── services/        # Business logic
│   ├── models/          # Data models & validation schemas
│   ├── repositories/    # Database access layer
│   ├── middleware/      # Auth, validation, error handling
│   ├── routes/          # Route definitions
│   ├── utils/           # Helper functions
│   ├── types/           # TypeScript type definitions
│   └── database/        # Migrations, seeds, connection
├── tests/               # Test files
├── docs/                # API documentation
├── docker/              # Docker configurations
└── scripts/             # Build & deployment scripts
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- npm 8+
- Docker & Docker Compose
- PostgreSQL 15+ (or use Docker)
- Redis 7+ (or use Docker)

### 1. Clone and Install

```bash
git clone <repository-url>
cd chill-panda-backend
npm install
```

### 2. Environment Setup

```bash
# Copy environment template
cp .env.example .env

# Edit .env with your configuration
nano .env
```

### 3. Database Setup

```bash
# Start PostgreSQL and Redis with Docker
npm run docker:up

# Generate Prisma client
npm run db:generate

# Run database migrations
npm run db:migrate

# Seed database with test data
npm run db:seed
```

### 4. Development

```bash
# Start development server
npm run dev

# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Lint code
npm run lint

# Format code
npm run format
```

## 🗄️ Database Schema

### Core Tables

- **users**: User accounts with KYC status
- **wallets**: Token balances and credit scores
- **games**: Game instances and metadata
- **game_participants**: Players in games with results
- **loans**: Interest-free loan records
- **transactions**: All token movements and operations

### Token System

- **CHILL**: Primary gaming token for stakes and rewards
- **BAMBOO**: Loan currency backed by CHILL collateral
- **Staking**: Lock CHILL tokens to improve credit score

## 🔑 API Documentation

### Base URL
```
Development: http://localhost:3000/api
```

### Authentication
All protected endpoints require JWT token in Authorization header:
```
Authorization: Bearer <access_token>
```

### Core Endpoints

#### Authentication
```http
POST /api/auth/register     # Register new user
POST /api/auth/login        # User login
POST /api/auth/refresh      # Refresh tokens
GET  /api/auth/profile      # Get user profile
PUT  /api/auth/profile      # Update profile
POST /api/auth/logout       # Logout current session
```

#### Wallet Management
```http
GET  /api/wallet/balance           # Get token balances
POST /api/wallet/purchase          # Buy tokens
POST /api/wallet/stake             # Stake CHILL tokens
POST /api/wallet/unstake           # Unstake tokens
POST /api/wallet/transfer          # Transfer tokens
GET  /api/wallet/transactions      # Transaction history
GET  /api/wallet/stats             # Wallet statistics
```

### API Response Format

#### Success Response
```json
{
  "success": true,
  "data": {...},
  "message": "Optional success message"
}
```

#### Error Response
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable error message",
    "details": {...} // Optional additional details
  }
}
```

## 🧪 Testing

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage report
npm run test:coverage
```

### Test Categories

- **Unit Tests**: Individual service/function testing
- **Integration Tests**: Full API endpoint testing
- **Coverage**: Minimum 80% code coverage required

### Test Database

Tests use a separate test database to avoid conflicts with development data.

## 🔒 Security Features

- **JWT Authentication** with access/refresh token pattern
- **Password Hashing** with bcrypt (10 rounds)
- **Input Validation** with Zod schemas
- **Rate Limiting** (100 requests/minute per IP)
- **CORS Protection** with configurable origins
- **Security Headers** via Helmet.js
- **SQL Injection Prevention** via Prisma ORM

## 🐳 Docker Setup

### Development Environment

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop all services
docker-compose down
```

### Services

- **PostgreSQL**: Port 5432
- **Redis**: Port 6379
- **pgAdmin**: Port 8080 (optional, development profile)

## 📊 Monitoring & Logging

### Logging

- **Development**: Console output with colors
- **Production**: JSON format to files
- **Levels**: error, warn, info, debug
- **Request Logging**: Morgan middleware

### Health Check

```http
GET /health
```

Returns server status, uptime, and environment info.

## 🚀 Deployment

### Production Build

```bash
# Build TypeScript
npm run build

# Start production server
npm start
```

### Environment Variables

Key environment variables for production:

```bash
NODE_ENV=production
DATABASE_URL=postgresql://user:pass@host:5432/db
JWT_ACCESS_SECRET=your-secret-key
JWT_REFRESH_SECRET=your-refresh-secret
REDIS_HOST=your-redis-host
REDIS_PASSWORD=your-redis-password
```

## 🔄 Development Workflow

### Code Quality

```bash
# Lint and format before commits
npm run lint:fix
npm run format

# Run type checking
npx tsc --noEmit

# Run tests
npm test
```

### Git Hooks

Consider setting up pre-commit hooks for:
- ESLint checking
- Prettier formatting
- Test execution
- TypeScript compilation

## 🎮 Gaming Features (Coming Soon)

### Phase 2 Implementation
- Real-time game management
- Socket.io for live games
- Matchmaking system
- Game state management
- Tournament support

### Phase 3 Features
- Loan system implementation
- Group buying functionality
- Prediction markets
- Advanced analytics

## 📈 Performance Considerations

### Database
- Connection pooling enabled
- Query optimization with Prisma
- Redis caching for frequently accessed data
- Database indexing for optimal performance

### Caching Strategy
- User data cached for 1 hour
- Game sessions cached during active play
- Transaction history pagination

### Rate Limiting
- 100 requests per 15 minutes per IP
- Configurable limits per endpoint
- Redis-based rate limiting storage

## 🤝 Contributing

### Development Setup

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Make changes and add tests
4. Ensure all tests pass: `npm test`
5. Lint code: `npm run lint:fix`
6. Commit changes: `git commit -m 'Add amazing feature'`
7. Push branch: `git push origin feature/amazing-feature`
8. Open Pull Request

### Code Standards

- TypeScript strict mode
- No `any` types allowed
- 80%+ test coverage
- ESLint + Prettier formatting
- Comprehensive error handling

## 📝 API Examples

### User Registration

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "player@chillpanda.com",
    "username": "player1",
    "password": "securepassword123"
  }'
```

### Token Purchase

```bash
curl -X POST http://localhost:3000/api/wallet/purchase \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-token>" \
  -d '{
    "amount": 100,
    "tokenType": "CHILL"
  }'
```

### Get Wallet Balance

```bash
curl -X GET http://localhost:3000/api/wallet/balance \
  -H "Authorization: Bearer <your-token>"
```

## 🐛 Troubleshooting

### Common Issues

1. **Database Connection Errors**
   - Ensure PostgreSQL is running
   - Check DATABASE_URL in .env
   - Verify database exists

2. **Redis Connection Issues**
   - Ensure Redis is running
   - Check REDIS_HOST and REDIS_PORT
   - Verify Redis password if set

3. **JWT Token Issues**
   - Check JWT secrets in .env
   - Ensure tokens haven't expired
   - Verify Authorization header format

4. **Type Errors**
   - Run `npm run build` to check TypeScript
   - Ensure all dependencies are installed
   - Check import paths with @ alias

### Debug Mode

Set environment variable for detailed logging:
```bash
LOG_LEVEL=debug npm run dev
```

## 📞 Support

For issues and questions:
- Create GitHub Issues for bugs
- Check existing documentation
- Review test files for usage examples

---

**Built with ❤️ by the Chill Panda Team**

🐼 *Making gaming fair, fun, and financially rewarding!*#   c h i l l _ p a n d a  
 