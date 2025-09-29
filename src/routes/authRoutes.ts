import { Router } from 'express';
import { AuthController } from '@/controllers/AuthController';
import { authenticateToken } from '@/middleware/auth';
import { validateRequest, validateQuery } from '@/middleware/validation';
import {
  CreateUserSchema,
  LoginSchema,
  UpdateUserProfileSchema,
  RefreshTokenSchema,
} from '@/models/schemas';
import { z } from 'zod';

const router = Router();
const authController = new AuthController();

// Change password schema
const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128, 'New password is too long'),
});

// Email/username availability check schemas
const EmailCheckSchema = z.object({
  email: z.string().email('Invalid email format'),
});

const UsernameCheckSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters'),
});

// Public routes (no authentication required)
router.post('/register', validateRequest(CreateUserSchema), authController.register);
router.post('/login', validateRequest(LoginSchema), authController.login);
router.post('/refresh', validateRequest(RefreshTokenSchema), authController.refreshToken);

// Availability check routes
router.get('/check-email', validateQuery(EmailCheckSchema), authController.checkEmailAvailability);
router.get('/check-username', validateQuery(UsernameCheckSchema), authController.checkUsernameAvailability);

// Protected routes (authentication required)
router.use(authenticateToken);

router.get('/profile', authController.getProfile);
router.put('/profile', validateRequest(UpdateUserProfileSchema), authController.updateProfile);
router.post('/change-password', validateRequest(ChangePasswordSchema), authController.changePassword);
router.post('/logout', authController.logout);
router.post('/logout-all', authController.logoutAll);
router.get('/stats', authController.getUserStats);

export default router;