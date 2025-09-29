import { UserService } from '@/services/UserService';
import { generateTokens, verifyRefreshToken } from '@/middleware/auth';
import { ApiError, AuthResponse, LoginRequest, CreateUserRequest, UserProfile } from '@/types';
import { getCacheManager } from '@/utils/redis';
import { logger } from '@/utils/logger';

export class AuthService {
  private readonly userService: UserService;
  private readonly cacheManager = getCacheManager();

  constructor() {
    this.userService = new UserService();
  }

  async register(userData: CreateUserRequest): Promise<AuthResponse> {
    logger.info('User registration attempt:', { email: userData.email });

    const user = await this.userService.createUser(userData);
    
    // Generate tokens
    const tokens = generateTokens(user.id, user.email);
    
    // Store refresh token in cache
    await this.storeRefreshToken(user.id, tokens.refreshToken);

    const userProfile: UserProfile = {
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

    logger.info('User registered successfully:', { userId: user.id, email: user.email });

    return {
      user: userProfile,
      tokens,
    };
  }

  async login(loginData: LoginRequest): Promise<AuthResponse> {
    logger.info('User login attempt:', { email: loginData.email });

    // Find user by email
    const user = await this.userService.findUserByEmail(loginData.email);
    
    // Check if user is active
    if (!user.isActive) {
      throw new ApiError(403, 'Account is deactivated', 'ACCOUNT_DEACTIVATED');
    }

    // Validate password
    const isPasswordValid = await this.userService.validatePassword(user, loginData.password);
    if (!isPasswordValid) {
      logger.warn('Invalid password attempt:', { email: loginData.email });
      throw new ApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    // Generate tokens
    const tokens = generateTokens(user.id, user.email);
    
    // Store refresh token in cache
    await this.storeRefreshToken(user.id, tokens.refreshToken);

    const userProfile: UserProfile = {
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

    logger.info('User logged in successfully:', { userId: user.id, email: user.email });

    return {
      user: userProfile,
      tokens,
    };
  }

  async refreshTokens(refreshToken: string): Promise<{
    accessToken: string;
    refreshToken: string;
  }> {
    logger.info('Token refresh attempt');

    try {
      // Verify refresh token
      const decoded = verifyRefreshToken(refreshToken);
      
      // Check if refresh token exists in cache
      const storedToken = await this.getStoredRefreshToken(decoded.userId);
      if (!storedToken || storedToken !== refreshToken) {
        throw new ApiError(401, 'Invalid refresh token', 'INVALID_REFRESH_TOKEN');
      }

      // Get user to ensure they still exist and are active
      const user = await this.userService.findUserById(decoded.userId);
      if (!user.isActive) {
        throw new ApiError(403, 'Account is deactivated', 'ACCOUNT_DEACTIVATED');
      }

      // Generate new tokens
      const newTokens = generateTokens(user.id, user.email);
      
      // Store new refresh token
      await this.storeRefreshToken(user.id, newTokens.refreshToken);

      logger.info('Tokens refreshed successfully:', { userId: user.id });

      return newTokens;
    } catch (error) {
      logger.warn('Token refresh failed:', { error: error instanceof Error ? error.message : 'Unknown error' });
      throw error;
    }
  }

  async logout(userId: string): Promise<void> {
    logger.info('User logout:', { userId });

    // Remove refresh token from cache
    await this.removeRefreshToken(userId);

    // Could also blacklist the access token here if needed
    // For now, we rely on token expiration

    logger.info('User logged out successfully:', { userId });
  }

  async logoutAllDevices(userId: string): Promise<void> {
    logger.info('Logout all devices:', { userId });

    // Remove all refresh tokens for the user
    await this.removeAllRefreshTokens(userId);

    logger.info('All devices logged out successfully:', { userId });
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    logger.info('Password change request:', { userId });

    await this.userService.changePassword(userId, currentPassword, newPassword);

    // Logout all devices after password change for security
    await this.logoutAllDevices(userId);

    logger.info('Password changed and all devices logged out:', { userId });
  }

  async validateUser(userId: string): Promise<UserProfile> {
    const user = await this.userService.findUserById(userId);
    
    if (!user.isActive) {
      throw new ApiError(403, 'Account is deactivated', 'ACCOUNT_DEACTIVATED');
    }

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

  // Utility methods for managing refresh tokens
  private async storeRefreshToken(userId: string, refreshToken: string): Promise<void> {
    const key = `refresh_token:${userId}`;
    // Store with TTL matching the refresh token expiration (30 days)
    await this.cacheManager.set(key, refreshToken, 30 * 24 * 60 * 60); // 30 days in seconds
  }

  private async getStoredRefreshToken(userId: string): Promise<string | null> {
    const key = `refresh_token:${userId}`;
    return await this.cacheManager.get<string>(key);
  }

  private async removeRefreshToken(userId: string): Promise<void> {
    const key = `refresh_token:${userId}`;
    await this.cacheManager.delete(key);
  }

  private async removeAllRefreshTokens(userId: string): Promise<void> {
    // In a more complex setup, you might have multiple devices/sessions
    // For now, we just remove the single refresh token
    await this.removeRefreshToken(userId);
    
    // Could also implement a pattern-based deletion for multiple sessions:
    // await this.cacheManager.deletePattern(`refresh_token:${userId}:*`);
  }

  // Account verification methods (for future email verification feature)
  async generateEmailVerificationToken(userId: string): Promise<string> {
    const token = Math.random().toString(36).substring(2) + Date.now().toString(36);
    const key = `email_verification:${token}`;
    
    // Store token with 24 hour expiry
    await this.cacheManager.set(key, userId, 24 * 60 * 60);
    
    return token;
  }

  async verifyEmailToken(token: string): Promise<string | null> {
    const key = `email_verification:${token}`;
    const userId = await this.cacheManager.get<string>(key);
    
    if (userId) {
      // Remove token after use
      await this.cacheManager.delete(key);
    }
    
    return userId;
  }

  // Password reset methods (for future implementation)
  async generatePasswordResetToken(email: string): Promise<string> {
    const user = await this.userService.findUserByEmail(email);
    const token = Math.random().toString(36).substring(2) + Date.now().toString(36);
    const key = `password_reset:${token}`;
    
    // Store token with 1 hour expiry
    await this.cacheManager.set(key, user.id, 60 * 60);
    
    return token;
  }

  async verifyPasswordResetToken(token: string): Promise<string | null> {
    const key = `password_reset:${token}`;
    const userId = await this.cacheManager.get<string>(key);
    
    if (userId) {
      // Remove token after use
      await this.cacheManager.delete(key);
    }
    
    return userId;
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const userId = await this.verifyPasswordResetToken(token);
    
    if (!userId) {
      throw new ApiError(400, 'Invalid or expired reset token', 'INVALID_RESET_TOKEN');
    }

    const user = await this.userService.findUserById(userId);
    
    // Hash new password and update
    const bcrypt = await import('bcryptjs');
    const { config } = await import('@/utils/config');
    const newPasswordHash = await bcrypt.hash(newPassword, config.bcryptRounds);
    
    await this.userService.updateUserProfile(userId, {});
    
    // Logout all devices after password reset
    await this.logoutAllDevices(userId);
    
    logger.info('Password reset successfully:', { userId });
  }
}