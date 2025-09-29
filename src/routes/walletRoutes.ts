import { Router } from 'express';
import { WalletController } from '@/controllers/WalletController';
import { authenticateToken } from '@/middleware/auth';
import { validateRequest, validateQuery, validateParams } from '@/middleware/validation';
import {
  TokenPurchaseSchema,
  StakeSchema,
  UnstakeSchema,
  TransferSchema,
  TransactionFilterSchema,
  UuidParamSchema,
} from '@/models/schemas';
import { z } from 'zod';

const router = Router();
const walletController = new WalletController();

// Query schemas
const TokenStatsQuerySchema = z.object({
  tokenType: z.enum(['CHILL', 'BAMBOO']).optional().default('CHILL'),
  limit: z.string().regex(/^\d+$/, 'Limit must be a number').optional().default('10').transform(Number),
});

const DailyStatsQuerySchema = z.object({
  days: z.string().regex(/^\d+$/, 'Days must be a number').optional().default('30').transform(Number),
});

// All wallet routes require authentication
router.use(authenticateToken);

// Wallet balance
router.get('/balance', walletController.getBalance);

// Token operations
router.post('/purchase', validateRequest(TokenPurchaseSchema), walletController.purchaseTokens);
router.post('/stake', validateRequest(StakeSchema), walletController.stakeTokens);
router.post('/unstake', validateRequest(UnstakeSchema), walletController.unstakeTokens);
router.post('/transfer', validateRequest(TransferSchema), walletController.transferTokens);

// Transaction history
router.get('/transactions', validateQuery(TransactionFilterSchema), walletController.getTransactions);
router.get('/transactions/stats', walletController.getTransactionStats);
router.get('/transactions/:id', validateParams(UuidParamSchema), walletController.getTransaction);

// Token statistics
router.get('/stats', walletController.getTokenStats);
router.get('/top-holders', validateQuery(TokenStatsQuerySchema), walletController.getTopHolders);
router.get('/daily-stats', validateQuery(DailyStatsQuerySchema), walletController.getDailyStats);

export default router;