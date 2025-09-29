import { Request, Response, NextFunction } from 'express';
import { AuthService } from '@/services/AuthService';
import { UserService } from '@/services/UserService';
import { ApiResponse, AuthenticatedRequest } from '@/types';
import { logger } from '@/utils/logger';

export class AuthController {
  private readonly authService: AuthService;
  private readonly userService: UserService;

  constructor() {
    this.authService = new AuthService();
    this.userService = new UserService();
  }

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userData = req.body;
      const result = await this.authService.register(userData);

      const response: ApiResponse<typeof result> = {
        success: true,
        data: result,
        message: 'User registered successfully',
      };

      logger.info('User registration successful', { userId: result.user.id });
      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const loginData = req.body;
      const result = await this.authService.login(loginData);

      const response: ApiResponse<typeof result> = {
        success: true,
        data: result,
        message: 'Login successful',
      };

      logger.info('User login successful', { userId: result.user.id });
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  refreshToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { refreshToken } = req.body;
      const tokens = await this.authService.refreshTokens(refreshToken);

      const response: ApiResponse<typeof tokens> = {
        success: true,
        data: tokens,
        message: 'Tokens refreshed successfully',
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  logout = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.authService.logout(req.user.id);

      const response: ApiResponse = {
        success: true,
        message: 'Logged out successfully',
      };

      logger.info('User logout successful', { userId: req.user.id });
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  logoutAll = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.authService.logoutAllDevices(req.user.id);

      const response: ApiResponse = {
        success: true,
        message: 'Logged out from all devices successfully',
      };

      logger.info('User logout all devices successful', { userId: req.user.id });
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  getProfile = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userProfile = await this.userService.getUserProfile(req.user.id);

      const response: ApiResponse<typeof userProfile> = {
        success: true,
        data: userProfile,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  updateProfile = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const updateData = req.body;
      const updatedUser = await this.userService.updateUserProfile(req.user.id, updateData);

      const userProfile = await this.userService.getUserProfile(updatedUser.id);

      const response: ApiResponse<typeof userProfile> = {
        success: true,
        data: userProfile,
        message: 'Profile updated successfully',
      };

      logger.info('User profile updated', { userId: req.user.id });
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  changePassword = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { currentPassword, newPassword } = req.body;
      await this.authService.changePassword(req.user.id, currentPassword, newPassword);

      const response: ApiResponse = {
        success: true,
        message: 'Password changed successfully. Please login again.',
      };

      logger.info('User password changed', { userId: req.user.id });
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  getUserStats = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const stats = await this.userService.getUserStats(req.user.id);

      const response: ApiResponse<typeof stats> = {
        success: true,
        data: stats,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  checkEmailAvailability = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { email } = req.query;
      const isEmailTaken = await this.userService.isEmailTaken(email as string);

      const response: ApiResponse<{ available: boolean }> = {
        success: true,
        data: { available: !isEmailTaken },
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  checkUsernameAvailability = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { username } = req.query;
      const isUsernameTaken = await this.userService.isUsernameTaken(username as string);

      const response: ApiResponse<{ available: boolean }> = {
        success: true,
        data: { available: !isUsernameTaken },
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };
}