import bcrypt from 'bcryptjs';
import { UserRepository } from '@/repositories/UserRepository';
import { ApiError, UserProfile, CreateUserRequest, UserWithWallet } from '@/types';
import { config } from '@/utils/config';
import { logger } from '@/utils/logger';
import { getCacheManager } from '@/utils/redis';

export class UserService {
  private readonly userRepository: UserRepository;
  private readonly cacheManager = getCacheManager();

  constructor() {
    this.userRepository = new UserRepository();
  }

  async createUser(userData: CreateUserRequest): Promise<UserWithWallet> {
    logger.info('Creating new user:', { email: userData.email });

    // Check if user already exists
    const existingUserByEmail = await this.userRepository.findByEmail(userData.email);
    if (existingUserByEmail) {
      throw new ApiError(409, 'User with this email already exists', 'EMAIL_EXISTS');
    }

    if (userData.username) {
      const existingUserByUsername = await this.userRepository.findByUsername(userData.username);
      if (existingUserByUsername) {
        throw new ApiError(409, 'User with this username already exists', 'USERNAME_EXISTS');
      }
    }

    // Hash password
    const passwordHash = await bcrypt.hash(userData.password, config.bcryptRounds);

    // Create user with initial wallet
    const user = await this.userRepository.createWithWallet({
      email: userData.email,
      username: userData.username,
      passwordHash,
      phone: userData.phone,
      kycStatus: 'PENDING',
      isActive: true,
    }, {
      chillBalance: 0,
      bambooBalance: 0,
      stakedChill: 0,
      creditScore: 0,
    });

    // Cache user data
    await this.cacheUser(user);

    logger.info('User created successfully:', { userId: user.id, email: user.email });
    return user;
  }

  async findUserById(id: string): Promise<UserWithWallet> {
    // Try cache first
    const cacheKey = `user:${id}`;
    const cachedUser = await this.cacheManager.get<UserWithWallet>(cacheKey);
    
    if (cachedUser) {
      return cachedUser;
    }

    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');
    }

    // Cache the user
    await this.cacheUser(user);
    
    return user;
  }

  async findUserByEmail(email: string): Promise<UserWithWallet> {
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');
    }

    return user;
  }

  async validatePassword(user: UserWithWallet, password: string): Promise<boolean> {
    return await bcrypt.compare(password, user.passwordHash);
  }

  async updateUserProfile(userId: string, updateData: {
    username?: string;
    phone?: string;
  }): Promise<UserWithWallet> {
    logger.info('Updating user profile:', { userId });

    // Check if username is being updated and already exists
    if (updateData.username) {
      const existingUser = await this.userRepository.findByUsername(updateData.username);
      if (existingUser && existingUser.id !== userId) {
        throw new ApiError(409, 'Username already taken', 'USERNAME_EXISTS');
      }
    }

    const updatedUser = await this.userRepository.update(userId, updateData);
    
    // Update cache
    await this.cacheUser(updatedUser);
    
    logger.info('User profile updated successfully:', { userId });
    return updatedUser;
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    logger.info('Changing password for user:', { userId });

    const user = await this.findUserById(userId);
    
    // Validate current password
    const isCurrentPasswordValid = await this.validatePassword(user, currentPassword);
    if (!isCurrentPasswordValid) {
      throw new ApiError(400, 'Current password is incorrect', 'INVALID_CURRENT_PASSWORD');
    }

    // Hash new password
    const newPasswordHash = await bcrypt.hash(newPassword, config.bcryptRounds);
    
    await this.userRepository.updatePassword(userId, newPasswordHash);
    
    // Clear user cache to force refresh
    await this.clearUserCache(userId);
    
    logger.info('Password changed successfully:', { userId });
  }

  async updateKycStatus(userId: string, status: 'PENDING' | 'VERIFIED' | 'REJECTED'): Promise<UserWithWallet> {
    logger.info('Updating KYC status:', { userId, status });

    const updatedUser = await this.userRepository.updateKycStatus(userId, status);
    
    // Update cache
    await this.cacheUser(updatedUser);
    
    logger.info('KYC status updated successfully:', { userId, status });
    return updatedUser;
  }

  async deactivateUser(userId: string): Promise<UserWithWallet> {
    logger.info('Deactivating user:', { userId });

    const deactivatedUser = await this.userRepository.deactivateUser(userId);
    
    // Update cache
    await this.cacheUser(deactivatedUser);
    
    logger.info('User deactivated successfully:', { userId });
    return deactivatedUser;
  }

  async reactivateUser(userId: string): Promise<UserWithWallet> {
    logger.info('Reactivating user:', { userId });

    const reactivatedUser = await this.userRepository.reactivateUser(userId);
    
    // Update cache
    await this.cacheUser(reactivatedUser);
    
    logger.info('User reactivated successfully:', { userId });
    return reactivatedUser;
  }

  async getUserProfile(userId: string): Promise<UserProfile> {
    const user = await this.findUserById(userId);
    
    return {
      id: user.id,
      email: user.email,
      username: user.username,
      phone: user.phone,
      kycStatus: user.kycStatus,
      isActive: user.isActive,
      createdAt: user.createdAt,
      wallet: user.wallet ? {
        chillBalance: user.wallet.chillBalance.toString(),
        bambooBalance: user.wallet.bambooBalance.toString(),
        stakedChill: user.wallet.stakedChill.toString(),
        creditScore: user.wallet.creditScore,
      } : null,
    };
  }

  async getUserStats(userId: string): Promise<{
    totalGamesPlayed: number;
    totalGamesWon: number;
    winRate: number;
    totalStaked: number;
    totalEarned: number;
  }> {
    const stats = await this.userRepository.getUserStats(userId);
    if (!stats) {
      throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');
    }
    
    return stats;
  }

  async searchUsers(searchTerm: string, params: {
    page?: number;
    limit?: number;
  }): Promise<{
    users: UserProfile[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { page = 1, limit = 10 } = params;
    const skip = (page - 1) * limit;

    const users = await this.userRepository.searchUsers(searchTerm, {
      skip,
      take: limit,
    });

    const total = await this.userRepository.count({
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
    });

    const userProfiles = users.map(user => ({
      id: user.id,
      email: user.email,
      username: user.username,
      phone: user.phone,
      kycStatus: user.kycStatus,
      isActive: user.isActive,
      createdAt: user.createdAt,
      wallet: user.wallet ? {
        chillBalance: user.wallet.chillBalance.toString(),
        bambooBalance: user.wallet.bambooBalance.toString(),
        stakedChill: user.wallet.stakedChill.toString(),
        creditScore: user.wallet.creditScore,
      } : null,
    }));

    return {
      users: userProfiles,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async isEmailTaken(email: string): Promise<boolean> {
    return await this.userRepository.exists({ email });
  }

  async isUsernameTaken(username: string): Promise<boolean> {
    return await this.userRepository.exists({ username });
  }

  private async cacheUser(user: UserWithWallet): Promise<void> {
    const cacheKey = `user:${user.id}`;
    await this.cacheManager.set(cacheKey, user, 3600); // Cache for 1 hour
  }

  private async clearUserCache(userId: string): Promise<void> {
    const cacheKey = `user:${userId}`;
    await this.cacheManager.delete(cacheKey);
  }
}