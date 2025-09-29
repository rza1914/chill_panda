import { User, Wallet, Game, GameParticipant, Loan, Transaction } from '@prisma/client';

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// User types
export interface UserWithWallet extends User {
  wallet: Wallet | null;
}

export interface UserProfile {
  id: string;
  email: string;
  username: string | null;
  phone: string | null;
  kycStatus: string;
  isActive: boolean;
  createdAt: Date;
  wallet: {
    chillBalance: string;
    bambooBalance: string;
    stakedChill: string;
    creditScore: number;
  } | null;
}

export interface CreateUserRequest {
  email: string;
  username?: string;
  password: string;
  phone?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: UserProfile;
  tokens: {
    accessToken: string;
    refreshToken: string;
  };
}

// JWT Payload
export interface JwtPayload {
  userId: string;
  email: string;
  type: 'access' | 'refresh';
  iat: number;
  exp: number;
}

// Game types
export interface GameWithParticipants extends Game {
  participants: (GameParticipant & { user: Pick<User, 'id' | 'username'> })[];
  creator: Pick<User, 'id' | 'username'>;
  winner?: Pick<User, 'id' | 'username'> | null;
}

export interface CreateGameRequest {
  type: 'CHESS' | 'HOKM' | 'BACKGAMMON';
  stakeAmount: number;
  maxPlayers: number;
}

export interface JoinGameRequest {
  gameId: string;
}

export interface CompleteGameRequest {
  gameId: string;
  winnerId: string;
  results: Array<{
    userId: string;
    result: 'WIN' | 'LOSE' | 'DRAW';
  }>;
}

// Wallet types
export interface WalletBalance {
  chillBalance: string;
  bambooBalance: string;
  stakedChill: string;
  creditScore: number;
}

export interface TokenPurchaseRequest {
  amount: number;
  tokenType: 'CHILL' | 'BAMBOO';
}

export interface StakeRequest {
  amount: number;
}

export interface TransferRequest {
  toUserId: string;
  amount: number;
  tokenType: 'CHILL' | 'BAMBOO';
}

// Loan types
export interface LoanWithBorrower extends Loan {
  borrower: Pick<User, 'id' | 'username' | 'email'>;
}

export interface CreateLoanRequest {
  amountBamboo: number;
  collateralChill: number;
  durationDays: number;
}

// Transaction types
export interface TransactionWithDetails extends Transaction {
  user: Pick<User, 'id' | 'username'>;
  game?: Pick<Game, 'id' | 'type'> | null;
  loan?: Pick<Loan, 'id'> | null;
}

// Validation schemas (Zod)
export interface ValidationError {
  field: string;
  message: string;
}

// Request with user context
export interface AuthenticatedRequest extends Express.Request {
  user: {
    id: string;
    email: string;
  };
}

// Socket.io types
export interface GameSocketData {
  gameId: string;
  userId: string;
  action: 'move' | 'chat' | 'leave' | 'surrender';
  data?: any;
}

export interface SocketUser {
  id: string;
  username: string;
  gameId?: string;
}

// Error types
export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly isOperational: boolean;

  constructor(statusCode: number, message: string, code?: string, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.code = code || 'GENERIC_ERROR';
    this.isOperational = isOperational;

    Error.captureStackTrace(this, this.constructor);
  }
}

// Database connection config
export interface DatabaseConfig {
  url: string;
  maxConnections?: number;
  connectionTimeoutMillis?: number;
}

// Redis config
export interface RedisConfig {
  host: string;
  port: number;
  password?: string;
  db?: number;
}

// App config
export interface AppConfig {
  port: number;
  nodeEnv: string;
  corsOrigin: string;
  jwtAccessSecret: string;
  jwtRefreshSecret: string;
  jwtAccessExpiresIn: string;
  jwtRefreshExpiresIn: string;
  bcryptRounds: number;
  rateLimitWindowMs: number;
  rateLimitMaxRequests: number;
  database: DatabaseConfig;
  redis: RedisConfig;
}