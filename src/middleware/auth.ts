import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ApiError, JwtPayload, AuthenticatedRequest } from '@/types';
import { config } from '@/utils/config';
import { logger } from '@/utils/logger';

export function authenticateToken(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null;

  if (!token) {
    return next(new ApiError(401, 'Access token required', 'TOKEN_REQUIRED'));
  }

  try {
    const decoded = jwt.verify(token, config.jwtAccessSecret) as JwtPayload;
    
    if (decoded.type !== 'access') {
      return next(new ApiError(401, 'Invalid token type', 'INVALID_TOKEN_TYPE'));
    }

    (req as AuthenticatedRequest).user = {
      id: decoded.userId,
      email: decoded.email,
    };

    next();
  } catch (error) {
    logger.error('JWT verification failed:', error);
    
    if (error instanceof jwt.TokenExpiredError) {
      return next(new ApiError(401, 'Token has expired', 'TOKEN_EXPIRED'));
    } else if (error instanceof jwt.JsonWebTokenError) {
      return next(new ApiError(401, 'Invalid token', 'INVALID_TOKEN'));
    }
    
    next(new ApiError(401, 'Token verification failed', 'TOKEN_VERIFICATION_FAILED'));
  }
}

export function generateTokens(userId: string, email: string): { accessToken: string; refreshToken: string } {
  const accessTokenPayload: Omit<JwtPayload, 'iat' | 'exp'> = {
    userId,
    email,
    type: 'access',
  };

  const refreshTokenPayload: Omit<JwtPayload, 'iat' | 'exp'> = {
    userId,
    email,
    type: 'refresh',
  };

  const accessToken = jwt.sign(accessTokenPayload, config.jwtAccessSecret, {
    expiresIn: config.jwtAccessExpiresIn,
  });

  const refreshToken = jwt.sign(refreshTokenPayload, config.jwtRefreshSecret, {
    expiresIn: config.jwtRefreshExpiresIn,
  });

  return { accessToken, refreshToken };
}

export function verifyRefreshToken(token: string): JwtPayload {
  const decoded = jwt.verify(token, config.jwtRefreshSecret) as JwtPayload;
  
  if (decoded.type !== 'refresh') {
    throw new ApiError(401, 'Invalid token type', 'INVALID_TOKEN_TYPE');
  }

  return decoded;
}