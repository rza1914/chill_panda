import { z } from 'zod';

// User schemas
export const CreateUserSchema = z.object({
  email: z.string().email('Invalid email format').min(1, 'Email is required'),
  username: z.string().min(3, 'Username must be at least 3 characters').max(50, 'Username must be less than 50 characters').optional(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128, 'Password is too long'),
  phone: z.string().regex(/^\+?[\d\s-()]+$/, 'Invalid phone number format').optional(),
});

export const LoginSchema = z.object({
  email: z.string().email('Invalid email format').min(1, 'Email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const UpdateUserProfileSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters').max(50, 'Username must be less than 50 characters').optional(),
  phone: z.string().regex(/^\+?[\d\s-()]+$/, 'Invalid phone number format').optional(),
});

export const RefreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

// Game schemas
export const CreateGameSchema = z.object({
  type: z.enum(['CHESS', 'HOKM', 'BACKGAMMON'], {
    errorMap: () => ({ message: 'Game type must be CHESS, HOKM, or BACKGAMMON' }),
  }),
  stakeAmount: z.number()
    .positive('Stake amount must be positive')
    .min(1, 'Minimum stake amount is 1')
    .max(1000, 'Maximum stake amount is 1000'),
  maxPlayers: z.number()
    .int('Max players must be an integer')
    .min(2, 'Minimum 2 players required')
    .max(8, 'Maximum 8 players allowed'),
});

export const JoinGameSchema = z.object({
  gameId: z.string().uuid('Invalid game ID format'),
});

export const CompleteGameSchema = z.object({
  winnerId: z.string().uuid('Invalid winner ID format'),
  results: z.array(z.object({
    userId: z.string().uuid('Invalid user ID format'),
    result: z.enum(['WIN', 'LOSE', 'DRAW'], {
      errorMap: () => ({ message: 'Result must be WIN, LOSE, or DRAW' }),
    }),
  })).min(1, 'At least one result is required'),
});

// Wallet schemas
export const TokenPurchaseSchema = z.object({
  amount: z.number()
    .positive('Amount must be positive')
    .min(1, 'Minimum purchase amount is 1')
    .max(10000, 'Maximum purchase amount is 10000'),
  tokenType: z.enum(['CHILL', 'BAMBOO'], {
    errorMap: () => ({ message: 'Token type must be CHILL or BAMBOO' }),
  }),
});

export const StakeSchema = z.object({
  amount: z.number()
    .positive('Amount must be positive')
    .min(1, 'Minimum stake amount is 1'),
});

export const UnstakeSchema = z.object({
  amount: z.number()
    .positive('Amount must be positive')
    .min(1, 'Minimum unstake amount is 1'),
});

export const TransferSchema = z.object({
  toUserId: z.string().uuid('Invalid recipient user ID format'),
  amount: z.number()
    .positive('Amount must be positive')
    .min(1, 'Minimum transfer amount is 1'),
  tokenType: z.enum(['CHILL', 'BAMBOO'], {
    errorMap: () => ({ message: 'Token type must be CHILL or BAMBOO' }),
  }),
});

// Loan schemas
export const CreateLoanSchema = z.object({
  amountBamboo: z.number()
    .positive('Loan amount must be positive')
    .min(10, 'Minimum loan amount is 10 BAMBOO')
    .max(10000, 'Maximum loan amount is 10000 BAMBOO'),
  collateralChill: z.number()
    .positive('Collateral amount must be positive')
    .min(1, 'Minimum collateral is 1 CHILL'),
  durationDays: z.number()
    .int('Duration must be an integer')
    .min(1, 'Minimum loan duration is 1 day')
    .max(365, 'Maximum loan duration is 365 days'),
});

export const RepayLoanSchema = z.object({
  loanId: z.string().uuid('Invalid loan ID format'),
});

// Query parameter schemas
export const PaginationSchema = z.object({
  page: z.string().regex(/^\d+$/, 'Page must be a number').optional().default('1').transform(Number),
  limit: z.string().regex(/^\d+$/, 'Limit must be a number').optional().default('10').transform(Number),
});

export const GameFilterSchema = z.object({
  type: z.enum(['CHESS', 'HOKM', 'BACKGAMMON']).optional(),
  status: z.enum(['WAITING', 'ACTIVE', 'COMPLETED', 'CANCELLED']).optional(),
  minStake: z.string().regex(/^\d+(\.\d+)?$/, 'Minimum stake must be a number').optional().transform(Number),
  maxStake: z.string().regex(/^\d+(\.\d+)?$/, 'Maximum stake must be a number').optional().transform(Number),
}).merge(PaginationSchema);

export const TransactionFilterSchema = z.object({
  type: z.enum(['GAME_WIN', 'GAME_LOSE', 'LOAN_DISBURSED', 'LOAN_REPAID', 'PURCHASE', 'STAKE', 'UNSTAKE', 'TOKEN_PURCHASE']).optional(),
  startDate: z.string().datetime('Invalid start date format').optional(),
  endDate: z.string().datetime('Invalid end date format').optional(),
}).merge(PaginationSchema);

// Path parameter schemas
export const UuidParamSchema = z.object({
  id: z.string().uuid('Invalid ID format'),
});

export const GameParamSchema = z.object({
  gameId: z.string().uuid('Invalid game ID format'),
});

export const UserParamSchema = z.object({
  userId: z.string().uuid('Invalid user ID format'),
});

// Type exports for use in controllers
export type CreateUserRequest = z.infer<typeof CreateUserSchema>;
export type LoginRequest = z.infer<typeof LoginSchema>;
export type UpdateUserProfileRequest = z.infer<typeof UpdateUserProfileSchema>;
export type RefreshTokenRequest = z.infer<typeof RefreshTokenSchema>;
export type CreateGameRequest = z.infer<typeof CreateGameSchema>;
export type JoinGameRequest = z.infer<typeof JoinGameSchema>;
export type CompleteGameRequest = z.infer<typeof CompleteGameSchema>;
export type TokenPurchaseRequest = z.infer<typeof TokenPurchaseSchema>;
export type StakeRequest = z.infer<typeof StakeSchema>;
export type UnstakeRequest = z.infer<typeof UnstakeSchema>;
export type TransferRequest = z.infer<typeof TransferSchema>;
export type CreateLoanRequest = z.infer<typeof CreateLoanSchema>;
export type RepayLoanRequest = z.infer<typeof RepayLoanSchema>;
export type PaginationQuery = z.infer<typeof PaginationSchema>;
export type GameFilterQuery = z.infer<typeof GameFilterSchema>;
export type TransactionFilterQuery = z.infer<typeof TransactionFilterSchema>;