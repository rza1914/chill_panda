import { Transaction, Prisma } from '@prisma/client';
import { prisma } from '@/database';
import { ApiError, TransactionWithDetails, PaginatedResponse } from '@/types';
import { logger } from '@/utils/logger';

export class TransactionService {
  async createTransaction(data: {
    userId: string;
    type: 'GAME_WIN' | 'GAME_LOSE' | 'LOAN_DISBURSED' | 'LOAN_REPAID' | 'PURCHASE' | 'STAKE' | 'UNSTAKE' | 'TOKEN_PURCHASE';
    amountChill?: number;
    amountBamboo?: number;
    referenceId?: string;
    description?: string;
  }): Promise<Transaction> {
    logger.info('Creating transaction:', data);

    const transaction = await prisma.transaction.create({
      data: {
        userId: data.userId,
        type: data.type,
        amountChill: data.amountChill || 0,
        amountBamboo: data.amountBamboo || 0,
        referenceId: data.referenceId,
        description: data.description,
      },
    });

    logger.info('Transaction created:', { transactionId: transaction.id });
    return transaction;
  }

  async getTransactionById(id: string): Promise<TransactionWithDetails | null> {
    return await prisma.transaction.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            username: true,
          },
        },
        game: {
          select: {
            id: true,
            type: true,
          },
        },
        loan: {
          select: {
            id: true,
          },
        },
      },
    });
  }

  async getUserTransactions(
    userId: string,
    params: {
      page?: number;
      limit?: number;
      type?: string;
      startDate?: string;
      endDate?: string;
    }
  ): Promise<PaginatedResponse<TransactionWithDetails>> {
    const { page = 1, limit = 10, type, startDate, endDate } = params;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: Prisma.TransactionWhereInput = {
      userId,
    };

    if (type) {
      where.type = type as any;
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        where.createdAt.lte = new Date(endDate);
      }
    }

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
        include: {
          user: {
            select: {
              id: true,
              username: true,
            },
          },
          game: {
            select: {
              id: true,
              type: true,
            },
          },
          loan: {
            select: {
              id: true,
            },
          },
        },
      }),
      prisma.transaction.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      success: true,
      data: transactions,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  async getAllTransactions(params: {
    page?: number;
    limit?: number;
    type?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<PaginatedResponse<TransactionWithDetails>> {
    const { page = 1, limit = 10, type, startDate, endDate } = params;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: Prisma.TransactionWhereInput = {};

    if (type) {
      where.type = type as any;
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        where.createdAt.lte = new Date(endDate);
      }
    }

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
        include: {
          user: {
            select: {
              id: true,
              username: true,
            },
          },
          game: {
            select: {
              id: true,
              type: true,
            },
          },
          loan: {
            select: {
              id: true,
            },
          },
        },
      }),
      prisma.transaction.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      success: true,
      data: transactions,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  async getTransactionStats(userId?: string): Promise<{
    totalTransactions: number;
    totalChillFlow: string;
    totalBambooFlow: string;
    transactionsByType: Array<{
      type: string;
      count: number;
      totalChill: string;
      totalBamboo: string;
    }>;
  }> {
    const where = userId ? { userId } : {};

    const [totalCount, typeStats] = await Promise.all([
      prisma.transaction.count({ where }),
      prisma.transaction.groupBy({
        by: ['type'],
        where,
        _count: {
          id: true,
        },
        _sum: {
          amountChill: true,
          amountBamboo: true,
        },
      }),
    ]);

    const totalChillFlow = await prisma.transaction.aggregate({
      where,
      _sum: {
        amountChill: true,
      },
    });

    const totalBambooFlow = await prisma.transaction.aggregate({
      where,
      _sum: {
        amountBamboo: true,
      },
    });

    const transactionsByType = typeStats.map(stat => ({
      type: stat.type,
      count: stat._count.id,
      totalChill: (stat._sum.amountChill || 0).toString(),
      totalBamboo: (stat._sum.amountBamboo || 0).toString(),
    }));

    return {
      totalTransactions: totalCount,
      totalChillFlow: (totalChillFlow._sum.amountChill || 0).toString(),
      totalBambooFlow: (totalBambooFlow._sum.amountBamboo || 0).toString(),
      transactionsByType,
    };
  }

  async getRecentTransactions(limit = 10): Promise<TransactionWithDetails[]> {
    return await prisma.transaction.findMany({
      take: limit,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
          },
        },
        game: {
          select: {
            id: true,
            type: true,
          },
        },
        loan: {
          select: {
            id: true,
          },
        },
      },
    });
  }

  async getTransactionsByDateRange(
    startDate: Date,
    endDate: Date,
    userId?: string
  ): Promise<TransactionWithDetails[]> {
    const where: Prisma.TransactionWhereInput = {
      createdAt: {
        gte: startDate,
        lte: endDate,
      },
    };

    if (userId) {
      where.userId = userId;
    }

    return await prisma.transaction.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
          },
        },
        game: {
          select: {
            id: true,
            type: true,
          },
        },
        loan: {
          select: {
            id: true,
          },
        },
      },
    });
  }

  async getDailyTransactionStats(days = 30): Promise<Array<{
    date: string;
    totalTransactions: number;
    totalChillVolume: string;
    totalBambooVolume: string;
  }>> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const transactions = await prisma.transaction.findMany({
      where: {
        createdAt: {
          gte: startDate,
        },
      },
      select: {
        createdAt: true,
        amountChill: true,
        amountBamboo: true,
      },
    });

    // Group transactions by date
    const dailyStats = new Map<string, {
      count: number;
      chillVolume: number;
      bambooVolume: number;
    }>();

    transactions.forEach(transaction => {
      const dateKey = transaction.createdAt.toISOString().split('T')[0];
      const existing = dailyStats.get(dateKey) || {
        count: 0,
        chillVolume: 0,
        bambooVolume: 0,
      };

      existing.count += 1;
      existing.chillVolume += Math.abs(Number(transaction.amountChill));
      existing.bambooVolume += Math.abs(Number(transaction.amountBamboo));

      dailyStats.set(dateKey, existing);
    });

    // Convert to array and sort by date
    return Array.from(dailyStats.entries())
      .map(([date, stats]) => ({
        date,
        totalTransactions: stats.count,
        totalChillVolume: stats.chillVolume.toString(),
        totalBambooVolume: stats.bambooVolume.toString(),
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  async getTopTransactions(
    limit = 10,
    tokenType: 'CHILL' | 'BAMBOO' = 'CHILL'
  ): Promise<TransactionWithDetails[]> {
    const amountField = tokenType === 'CHILL' ? 'amountChill' : 'amountBamboo';

    return await prisma.transaction.findMany({
      take: limit,
      where: {
        [amountField]: {
          gt: 0,
        },
      },
      orderBy: {
        [amountField]: 'desc',
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
          },
        },
        game: {
          select: {
            id: true,
            type: true,
          },
        },
        loan: {
          select: {
            id: true,
          },
        },
      },
    });
  }

  async deleteTransaction(id: string): Promise<Transaction> {
    const transaction = await this.getTransactionById(id);
    if (!transaction) {
      throw new ApiError(404, 'Transaction not found', 'TRANSACTION_NOT_FOUND');
    }

    return await prisma.transaction.delete({
      where: { id },
    });
  }

  async batchCreateTransactions(
    transactions: Array<{
      userId: string;
      type: 'GAME_WIN' | 'GAME_LOSE' | 'LOAN_DISBURSED' | 'LOAN_REPAID' | 'PURCHASE' | 'STAKE' | 'UNSTAKE' | 'TOKEN_PURCHASE';
      amountChill?: number;
      amountBamboo?: number;
      referenceId?: string;
      description?: string;
    }>
  ): Promise<void> {
    await prisma.transaction.createMany({
      data: transactions.map(tx => ({
        userId: tx.userId,
        type: tx.type,
        amountChill: tx.amountChill || 0,
        amountBamboo: tx.amountBamboo || 0,
        referenceId: tx.referenceId,
        description: tx.description,
      })),
    });
  }
}