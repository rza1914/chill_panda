import { Response, NextFunction } from 'express';
import { WalletService } from '@/services/WalletService';
import { TransactionService } from '@/services/TransactionService';
import { ApiResponse, AuthenticatedRequest } from '@/types';
import { logger } from '@/utils/logger';

export class WalletController {
  private readonly walletService: WalletService;
  private readonly transactionService: TransactionService;

  constructor() {
    this.walletService = new WalletService();
    this.transactionService = new TransactionService();
  }

  getBalance = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const balance = await this.walletService.getWalletBalance(req.user.id);

      const response: ApiResponse<typeof balance> = {
        success: true,
        data: balance,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  purchaseTokens = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { amount, tokenType } = req.body;
      const balance = await this.walletService.purchaseTokens(req.user.id, amount, tokenType);

      const response: ApiResponse<typeof balance> = {
        success: true,
        data: balance,
        message: `Successfully purchased ${amount} ${tokenType} tokens`,
      };

      logger.info('Token purchase completed', { userId: req.user.id, amount, tokenType });
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  stakeTokens = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { amount } = req.body;
      const balance = await this.walletService.stakeTokens(req.user.id, amount);

      const response: ApiResponse<typeof balance> = {
        success: true,
        data: balance,
        message: `Successfully staked ${amount} CHILL tokens`,
      };

      logger.info('Token staking completed', { userId: req.user.id, amount });
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  unstakeTokens = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { amount } = req.body;
      const balance = await this.walletService.unstakeTokens(req.user.id, amount);

      const response: ApiResponse<typeof balance> = {
        success: true,
        data: balance,
        message: `Successfully unstaked ${amount} CHILL tokens`,
      };

      logger.info('Token unstaking completed', { userId: req.user.id, amount });
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  transferTokens = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { toUserId, amount, tokenType } = req.body;
      const result = await this.walletService.transferTokens(req.user.id, toUserId, amount, tokenType);

      const response: ApiResponse<typeof result> = {
        success: true,
        data: result,
        message: `Successfully transferred ${amount} ${tokenType} tokens`,
      };

      logger.info('Token transfer completed', { 
        fromUserId: req.user.id, 
        toUserId, 
        amount, 
        tokenType 
      });
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  getTransactions = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { page, limit, type, startDate, endDate } = req.query;
      
      const transactions = await this.transactionService.getUserTransactions(req.user.id, {
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
        type: type as string,
        startDate: startDate as string,
        endDate: endDate as string,
      });

      res.status(200).json(transactions);
    } catch (error) {
      next(error);
    }
  };

  getTransactionStats = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const stats = await this.transactionService.getTransactionStats(req.user.id);

      const response: ApiResponse<typeof stats> = {
        success: true,
        data: stats,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  getTokenStats = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const stats = await this.walletService.getTokenStats();

      const response: ApiResponse<typeof stats> = {
        success: true,
        data: stats,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  getTopHolders = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { tokenType = 'CHILL', limit = 10 } = req.query;
      const holders = await this.walletService.getTopHolders(
        tokenType as 'CHILL' | 'BAMBOO',
        Number(limit)
      );

      const response: ApiResponse<typeof holders> = {
        success: true,
        data: holders,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  getDailyStats = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { days = 30 } = req.query;
      const stats = await this.transactionService.getDailyTransactionStats(Number(days));

      const response: ApiResponse<typeof stats> = {
        success: true,
        data: stats,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  getTransaction = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const transaction = await this.transactionService.getTransactionById(id);

      if (!transaction) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: 'TRANSACTION_NOT_FOUND',
            message: 'Transaction not found',
          },
        };
        res.status(404).json(response);
        return;
      }

      // Check if user owns this transaction
      if (transaction.userId !== req.user.id) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'You can only view your own transactions',
          },
        };
        res.status(403).json(response);
        return;
      }

      const response: ApiResponse<typeof transaction> = {
        success: true,
        data: transaction,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };
}