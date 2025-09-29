import { UserService } from '@/services/UserService';
import { UserRepository } from '@/repositories/UserRepository';
import { ApiError } from '@/types';

// Mock the repository
jest.mock('@/repositories/UserRepository');
jest.mock('@/utils/redis');

const MockedUserRepository = UserRepository as jest.MockedClass<typeof UserRepository>;

describe('UserService', () => {
  let userService: UserService;
  let mockUserRepository: jest.Mocked<UserRepository>;

  beforeEach(() => {
    jest.clearAllMocks();
    mockUserRepository = new MockedUserRepository() as jest.Mocked<UserRepository>;
    userService = new UserService();
    (userService as any).userRepository = mockUserRepository;
  });

  describe('createUser', () => {
    const userData = {
      email: 'test@example.com',
      username: 'testuser',
      password: 'password123',
    };

    it('should create a new user successfully', async () => {
      const mockUser = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        email: userData.email,
        username: userData.username,
        passwordHash: 'hashedpassword',
        phone: null,
        kycStatus: 'PENDING' as const,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        wallet: {
          id: '123e4567-e89b-12d3-a456-426614174001',
          userId: '123e4567-e89b-12d3-a456-426614174000',
          chillBalance: BigInt(0),
          bambooBalance: BigInt(0),
          stakedChill: BigInt(0),
          creditScore: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      };

      mockUserRepository.findByEmail.mockResolvedValue(null);
      mockUserRepository.findByUsername.mockResolvedValue(null);
      mockUserRepository.createWithWallet.mockResolvedValue(mockUser);

      const result = await userService.createUser(userData);

      expect(mockUserRepository.findByEmail).toHaveBeenCalledWith(userData.email);
      expect(mockUserRepository.findByUsername).toHaveBeenCalledWith(userData.username);
      expect(mockUserRepository.createWithWallet).toHaveBeenCalledWith(
        expect.objectContaining({
          email: userData.email,
          username: userData.username,
          passwordHash: expect.any(String),
        }),
        expect.any(Object)
      );
      expect(result).toEqual(mockUser);
    });

    it('should throw error if email already exists', async () => {
      const existingUser = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        email: userData.email,
        username: 'existinguser',
        passwordHash: 'hashedpassword',
        phone: null,
        kycStatus: 'PENDING' as const,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        wallet: null,
      };

      mockUserRepository.findByEmail.mockResolvedValue(existingUser);

      await expect(userService.createUser(userData)).rejects.toThrow(ApiError);
      await expect(userService.createUser(userData)).rejects.toMatchObject({
        statusCode: 409,
        code: 'EMAIL_EXISTS',
      });
    });

    it('should throw error if username already exists', async () => {
      const existingUser = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        email: 'other@example.com',
        username: userData.username,
        passwordHash: 'hashedpassword',
        phone: null,
        kycStatus: 'PENDING' as const,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        wallet: null,
      };

      mockUserRepository.findByEmail.mockResolvedValue(null);
      mockUserRepository.findByUsername.mockResolvedValue(existingUser);

      await expect(userService.createUser(userData)).rejects.toThrow(ApiError);
      await expect(userService.createUser(userData)).rejects.toMatchObject({
        statusCode: 409,
        code: 'USERNAME_EXISTS',
      });
    });
  });

  describe('findUserById', () => {
    const userId = '123e4567-e89b-12d3-a456-426614174000';

    it('should find user by id successfully', async () => {
      const mockUser = {
        id: userId,
        email: 'test@example.com',
        username: 'testuser',
        passwordHash: 'hashedpassword',
        phone: null,
        kycStatus: 'PENDING' as const,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        wallet: null,
      };

      mockUserRepository.findById.mockResolvedValue(mockUser);

      const result = await userService.findUserById(userId);

      expect(mockUserRepository.findById).toHaveBeenCalledWith(userId);
      expect(result).toEqual(mockUser);
    });

    it('should throw error if user not found', async () => {
      mockUserRepository.findById.mockResolvedValue(null);

      await expect(userService.findUserById(userId)).rejects.toThrow(ApiError);
      await expect(userService.findUserById(userId)).rejects.toMatchObject({
        statusCode: 404,
        code: 'USER_NOT_FOUND',
      });
    });
  });

  describe('validatePassword', () => {
    const mockUser = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      email: 'test@example.com',
      username: 'testuser',
      passwordHash: '$2b$10$abcdefghijklmnopqrstuvwxyz', // Mock bcrypt hash
      phone: null,
      kycStatus: 'PENDING' as const,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      wallet: null,
    };

    it('should validate correct password', async () => {
      // Mock bcrypt.compare to return true
      const bcrypt = require('bcryptjs');
      jest.spyOn(bcrypt, 'compare').mockResolvedValue(true);

      const result = await userService.validatePassword(mockUser, 'correctpassword');

      expect(result).toBe(true);
      expect(bcrypt.compare).toHaveBeenCalledWith('correctpassword', mockUser.passwordHash);
    });

    it('should reject incorrect password', async () => {
      // Mock bcrypt.compare to return false
      const bcrypt = require('bcryptjs');
      jest.spyOn(bcrypt, 'compare').mockResolvedValue(false);

      const result = await userService.validatePassword(mockUser, 'wrongpassword');

      expect(result).toBe(false);
      expect(bcrypt.compare).toHaveBeenCalledWith('wrongpassword', mockUser.passwordHash);
    });
  });

  describe('updateUserProfile', () => {
    const userId = '123e4567-e89b-12d3-a456-426614174000';
    const updateData = { username: 'newusername' };

    it('should update user profile successfully', async () => {
      const updatedUser = {
        id: userId,
        email: 'test@example.com',
        username: updateData.username,
        passwordHash: 'hashedpassword',
        phone: null,
        kycStatus: 'PENDING' as const,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        wallet: null,
      };

      mockUserRepository.findByUsername.mockResolvedValue(null);
      mockUserRepository.update.mockResolvedValue(updatedUser);

      const result = await userService.updateUserProfile(userId, updateData);

      expect(mockUserRepository.findByUsername).toHaveBeenCalledWith(updateData.username);
      expect(mockUserRepository.update).toHaveBeenCalledWith(userId, updateData);
      expect(result).toEqual(updatedUser);
    });

    it('should throw error if username already taken by another user', async () => {
      const existingUser = {
        id: 'different-user-id',
        email: 'other@example.com',
        username: updateData.username,
        passwordHash: 'hashedpassword',
        phone: null,
        kycStatus: 'PENDING' as const,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        wallet: null,
      };

      mockUserRepository.findByUsername.mockResolvedValue(existingUser);

      await expect(userService.updateUserProfile(userId, updateData)).rejects.toThrow(ApiError);
      await expect(userService.updateUserProfile(userId, updateData)).rejects.toMatchObject({
        statusCode: 409,
        code: 'USERNAME_EXISTS',
      });
    });
  });
});