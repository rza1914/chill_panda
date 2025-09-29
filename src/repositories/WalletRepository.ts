import { Wallet, Transaction, Prisma } from '@prisma/client';
import { prisma } from '@/database';

export class WalletRepository {
  async findByUserId(userId: string): Promise<Wallet | null> {
    return await prisma.wallet.findUnique({
      where: { userId },
    });
  }

  async update(userId: string, data: Prisma.WalletUpdateInput): Promise<Wallet> {
    return await prisma.wallet.update({
      where: { userId },
      data,
    });
  }

  async updateBalance(
    userId: string,
    chillAmount: number,
    bambooAmount: number
  ): Promise<Wallet> {
    return await prisma.wallet.update({
      where: { userId },
      data: {
        chillBalance: {
          increment: chillAmount,
        },
        bambooBalance: {
          increment: bambooAmount,
        },
      },
    });
  }

  async stake(userId: string, amount: number): Promise<Wallet> {
    const wallet = await this.findByUserId(userId);
    if (!wallet) {
      throw new Error('Wallet not found');
    }

    if (Number(wallet.chillBalance) < amount) {
      throw new Error('Insufficient CHILL balance');
    }

    return await prisma.wallet.update({
      where: { userId },
      data: {
        chillBalance: {
          decrement: amount,
        },
        stakedChill: {
          increment: amount,
        },
      },
    });
  }

  async unstake(userId: string, amount: number): Promise<Wallet> {
    const wallet = await this.findByUserId(userId);
    if (!wallet) {
      throw new Error('Wallet not found');
    }

    if (Number(wallet.stakedChill) < amount) {
      throw new Error('Insufficient staked CHILL balance');
    }

    return await prisma.wallet.update({
      where: { userId },
      data: {
        stakedChill: {
          decrement: amount,
        },
        chillBalance: {
          increment: amount,
        },
      },
    });
  }

  async transfer(
    fromUserId: string,
    toUserId: string,
    amount: number,
    tokenType: 'CHILL' | 'BAMBOO'
  ): Promise<{ fromWallet: Wallet; toWallet: Wallet }> {
    const field = tokenType === 'CHILL' ? 'chillBalance' : 'bambooBalance';

    const fromWallet = await this.findByUserId(fromUserId);
    if (!fromWallet) {
      throw new Error('Sender wallet not found');
    }

    const balance = Number(tokenType === 'CHILL' ? fromWallet.chillBalance : fromWallet.bambooBalance);
    if (balance < amount) {
      throw new Error(`Insufficient ${tokenType} balance`);
    }

    const toWallet = await this.findByUserId(toUserId);
    if (!toWallet) {
      throw new Error('Recipient wallet not found');
    }

    // Use transaction to ensure atomicity
    const result = await prisma.$transaction(async (tx) => {
      const updatedFromWallet = await tx.wallet.update({
        where: { userId: fromUserId },
        data: {
          [field]: {
            decrement: amount,
          },
        },
      });

      const updatedToWallet = await tx.wallet.update({
        where: { userId: toUserId },
        data: {
          [field]: {
            increment: amount,
          },
        },
      });

      return {
        fromWallet: updatedFromWallet,
        toWallet: updatedToWallet,
      };
    });

    return result;
  }

  async updateCreditScore(userId: string, creditScore: number): Promise<Wallet> {
    return await prisma.wallet.update({
      where: { userId },
      data: { creditScore },
    });
  }

  async getWalletWithTransactions(
    userId: string,
    transactionLimit = 10
  ): Promise<(Wallet & { transactions: Transaction[] }) | null> {
    return await prisma.wallet.findUnique({
      where: { userId },
      include: {
        user: {
          include: {
            transactions: {
              take: transactionLimit,
              orderBy: {
                createdAt: 'desc',
              },
            },
          },
        },
      },
    }) as any;
  }

  async getTotalStakedAmount(): Promise<number> {
    const result = await prisma.wallet.aggregate({
      _sum: {
        stakedChill: true,
      },
    });

    return Number(result._sum.stakedChill || 0);
  }

  async getTotalTokenSupply(): Promise<{
    totalChill: number;
    totalBamboo: number;
    totalStaked: number;
  }> {
    const result = await prisma.wallet.aggregate({
      _sum: {
        chillBalance: true,
        bambooBalance: true,
        stakedChill: true,
      },
    });

    return {
      totalChill: Number(result._sum.chillBalance || 0),
      totalBamboo: Number(result._sum.bambooBalance || 0),
      totalStaked: Number(result._sum.stakedChill || 0),
    };
  }

  async getTopHolders(tokenType: 'CHILL' | 'BAMBOO', limit = 10): Promise<Array<{
    userId: string;
    username: string | null;
    balance: number;
  }>> {
    const field = tokenType === 'CHILL' ? 'chillBalance' : 'bambooBalance';

    const wallets = await prisma.wallet.findMany({
      take: limit,
      orderBy: {
        [field]: 'desc',
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
          },
        },
      },
      where: {
        [field]: {
          gt: 0,
        },
      },
    });

    return wallets.map(wallet => ({
      userId: wallet.user.id,
      username: wallet.user.username,
      balance: Number(tokenType === 'CHILL' ? wallet.chillBalance : wallet.bambooBalance),
    }));
  }

  async getWalletsByBalance(
    tokenType: 'CHILL' | 'BAMBOO',
    minBalance: number,
    maxBalance?: number
  ): Promise<Wallet[]> {
    const field = tokenType === 'CHILL' ? 'chillBalance' : 'bambooBalance';

    const where: any = {
      [field]: {
        gte: minBalance,
      },
    };

    if (maxBalance !== undefined) {
      where[field].lte = maxBalance;
    }

    return await prisma.wallet.findMany({
      where,
      orderBy: {
        [field]: 'desc',
      },
    });
  }

  async batchUpdateBalances(updates: Array<{
    userId: string;
    chillAmount?: number;
    bambooAmount?: number;
  }>): Promise<void> {
    await prisma.$transaction(
      updates.map(update => 
        prisma.wallet.update({
          where: { userId: update.userId },
          data: {
            ...(update.chillAmount !== undefined && {
              chillBalance: { increment: update.chillAmount }
            }),
            ...(update.bambooAmount !== undefined && {
              bambooBalance: { increment: update.bambooAmount }
            }),
          },
        })
      )
    );
  }
}