import { User, Wallet, Prisma } from '@prisma/client';
import { prisma } from '@/database';
import { UserWithWallet } from '@/types';

export class UserRepository {
  async create(data: Prisma.UserCreateInput): Promise<UserWithWallet> {
    return await prisma.user.create({
      data,
      include: {
        wallet: true,
      },
    });
  }

  async findById(id: string): Promise<UserWithWallet | null> {
    return await prisma.user.findUnique({
      where: { id },
      include: {
        wallet: true,
      },
    });
  }

  async findByEmail(email: string): Promise<UserWithWallet | null> {
    return await prisma.user.findUnique({
      where: { email },
      include: {
        wallet: true,
      },
    });
  }

  async findByUsername(username: string): Promise<UserWithWallet | null> {
    return await prisma.user.findUnique({
      where: { username },
      include: {
        wallet: true,
      },
    });
  }

  async update(id: string, data: Prisma.UserUpdateInput): Promise<UserWithWallet> {
    return await prisma.user.update({
      where: { id },
      data,
      include: {
        wallet: true,
      },
    });
  }

  async updatePassword(id: string, passwordHash: string): Promise<User> {
    return await prisma.user.update({
      where: { id },
      data: { passwordHash },
    });
  }

  async delete(id: string): Promise<User> {
    return await prisma.user.delete({
      where: { id },
    });
  }

  async findMany(params: {
    skip?: number;
    take?: number;
    where?: Prisma.UserWhereInput;
    orderBy?: Prisma.UserOrderByWithRelationInput;
  }): Promise<UserWithWallet[]> {
    const { skip, take, where, orderBy } = params;
    
    return await prisma.user.findMany({
      skip,
      take,
      where,
      orderBy,
      include: {
        wallet: true,
      },
    });
  }

  async count(where?: Prisma.UserWhereInput): Promise<number> {
    return await prisma.user.count({ where });
  }

  async exists(where: Prisma.UserWhereUniqueInput): Promise<boolean> {
    const user = await prisma.user.findUnique({ where });
    return user !== null;
  }

  async createWithWallet(userData: Prisma.UserCreateInput, walletData?: Partial<Prisma.WalletCreateInput>): Promise<UserWithWallet> {
    return await prisma.user.create({
      data: {
        ...userData,
        wallet: {
          create: {
            chillBalance: walletData?.chillBalance || 0,
            bambooBalance: walletData?.bambooBalance || 0,
            stakedChill: walletData?.stakedChill || 0,
            creditScore: walletData?.creditScore || 0,
          },
        },
      },
      include: {
        wallet: true,
      },
    });
  }

  async updateKycStatus(id: string, kycStatus: 'PENDING' | 'VERIFIED' | 'REJECTED'): Promise<UserWithWallet> {
    return await prisma.user.update({
      where: { id },
      data: { kycStatus },
      include: {
        wallet: true,
      },
    });
  }

  async deactivateUser(id: string): Promise<UserWithWallet> {
    return await prisma.user.update({
      where: { id },
      data: { isActive: false },
      include: {
        wallet: true,
      },
    });
  }

  async reactivateUser(id: string): Promise<UserWithWallet> {
    return await prisma.user.update({
      where: { id },
      data: { isActive: true },
      include: {
        wallet: true,
      },
    });
  }

  async findActiveUsers(params: {
    skip?: number;
    take?: number;
    orderBy?: Prisma.UserOrderByWithRelationInput;
  }): Promise<UserWithWallet[]> {
    const { skip, take, orderBy } = params;
    
    return await prisma.user.findMany({
      skip,
      take,
      where: { isActive: true },
      orderBy,
      include: {
        wallet: true,
      },
    });
  }

  async findVerifiedUsers(params: {
    skip?: number;
    take?: number;
    orderBy?: Prisma.UserOrderByWithRelationInput;
  }): Promise<UserWithWallet[]> {
    const { skip, take, orderBy } = params;
    
    return await prisma.user.findMany({
      skip,
      take,
      where: { 
        isActive: true,
        kycStatus: 'VERIFIED',
      },
      orderBy,
      include: {
        wallet: true,
      },
    });
  }

  async searchUsers(searchTerm: string, params: {
    skip?: number;
    take?: number;
  }): Promise<UserWithWallet[]> {
    const { skip, take } = params;
    
    return await prisma.user.findMany({
      skip,
      take,
      where: {
        OR: [
          {
            username: {
              contains: searchTerm,
              mode: 'insensitive',
            },
          },
          {
            email: {
              contains: searchTerm,
              mode: 'insensitive',
            },
          },
        ],
        isActive: true,
      },
      include: {
        wallet: true,
      },
    });
  }

  async getUserStats(id: string): Promise<{
    totalGamesPlayed: number;
    totalGamesWon: number;
    winRate: number;
    totalStaked: number;
    totalEarned: number;
  } | null> {
    const user = await this.findById(id);
    if (!user) return null;

    const [totalGamesPlayed, totalGamesWon, totalStaked, totalEarned] = await Promise.all([
      prisma.gameParticipant.count({
        where: { userId: id },
      }),
      prisma.gameParticipant.count({
        where: { 
          userId: id,
          result: 'WIN',
        },
      }),
      prisma.transaction.aggregate({
        where: {
          userId: id,
          type: {
            in: ['GAME_LOSE'],
          },
        },
        _sum: {
          amountChill: true,
        },
      }),
      prisma.transaction.aggregate({
        where: {
          userId: id,
          type: {
            in: ['GAME_WIN'],
          },
        },
        _sum: {
          amountChill: true,
        },
      }),
    ]);

    const winRate = totalGamesPlayed > 0 ? (totalGamesWon / totalGamesPlayed) * 100 : 0;

    return {
      totalGamesPlayed,
      totalGamesWon,
      winRate: Number(winRate.toFixed(2)),
      totalStaked: Number(totalStaked._sum.amountChill || 0),
      totalEarned: Number(totalEarned._sum.amountChill || 0),
    };
  }
}