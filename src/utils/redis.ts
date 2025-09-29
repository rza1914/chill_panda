import { createClient, RedisClientType } from 'redis';
import { config } from '@/utils/config';
import { logger } from '@/utils/logger';

let redisClient: RedisClientType | null = null;

export async function connectToRedis(): Promise<RedisClientType> {
  try {
    if (redisClient?.isOpen) {
      return redisClient;
    }

    redisClient = createClient({
      socket: {
        host: config.redis.host,
        port: config.redis.port,
      },
      password: config.redis.password,
      database: config.redis.db,
    });

    redisClient.on('error', (error) => {
      logger.error('Redis client error:', error);
    });

    redisClient.on('connect', () => {
      logger.info('✅ Connected to Redis');
    });

    redisClient.on('disconnect', () => {
      logger.warn('⚠️  Disconnected from Redis');
    });

    await redisClient.connect();
    return redisClient;
  } catch (error) {
    logger.error('❌ Failed to connect to Redis:', error);
    throw error;
  }
}

export async function disconnectFromRedis(): Promise<void> {
  try {
    if (redisClient?.isOpen) {
      await redisClient.quit();
      logger.info('✅ Disconnected from Redis');
    }
  } catch (error) {
    logger.error('❌ Error disconnecting from Redis:', error);
  }
}

export function getRedisClient(): RedisClientType {
  if (!redisClient?.isOpen) {
    throw new Error('Redis client is not connected');
  }
  return redisClient;
}

// Cache utilities
export class CacheManager {
  private readonly client: RedisClientType;
  private readonly defaultTtl: number = 3600; // 1 hour in seconds

  constructor(client: RedisClientType) {
    this.client = client;
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const value = await this.client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      logger.error('Cache get error:', error);
      return null;
    }
  }

  async set<T>(key: string, value: T, ttl?: number): Promise<boolean> {
    try {
      const serializedValue = JSON.stringify(value);
      const result = await this.client.setEx(key, ttl || this.defaultTtl, serializedValue);
      return result === 'OK';
    } catch (error) {
      logger.error('Cache set error:', error);
      return false;
    }
  }

  async delete(key: string): Promise<boolean> {
    try {
      const result = await this.client.del(key);
      return result === 1;
    } catch (error) {
      logger.error('Cache delete error:', error);
      return false;
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      const result = await this.client.exists(key);
      return result === 1;
    } catch (error) {
      logger.error('Cache exists error:', error);
      return false;
    }
  }

  async expire(key: string, ttl: number): Promise<boolean> {
    try {
      const result = await this.client.expire(key, ttl);
      return result === 1;
    } catch (error) {
      logger.error('Cache expire error:', error);
      return false;
    }
  }

  async increment(key: string, increment = 1): Promise<number> {
    try {
      return await this.client.incrBy(key, increment);
    } catch (error) {
      logger.error('Cache increment error:', error);
      return 0;
    }
  }

  async decrement(key: string, decrement = 1): Promise<number> {
    try {
      return await this.client.decrBy(key, decrement);
    } catch (error) {
      logger.error('Cache decrement error:', error);
      return 0;
    }
  }

  // Pattern-based operations
  async deletePattern(pattern: string): Promise<number> {
    try {
      const keys = await this.client.keys(pattern);
      if (keys.length === 0) return 0;
      
      return await this.client.del(keys);
    } catch (error) {
      logger.error('Cache delete pattern error:', error);
      return 0;
    }
  }

  // Hash operations
  async hSet(key: string, field: string, value: any): Promise<boolean> {
    try {
      const result = await this.client.hSet(key, field, JSON.stringify(value));
      return result === 1;
    } catch (error) {
      logger.error('Cache hSet error:', error);
      return false;
    }
  }

  async hGet<T>(key: string, field: string): Promise<T | null> {
    try {
      const value = await this.client.hGet(key, field);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      logger.error('Cache hGet error:', error);
      return null;
    }
  }

  async hDel(key: string, ...fields: string[]): Promise<number> {
    try {
      return await this.client.hDel(key, fields);
    } catch (error) {
      logger.error('Cache hDel error:', error);
      return 0;
    }
  }

  // Set operations for game sessions
  async sAdd(key: string, ...members: string[]): Promise<number> {
    try {
      return await this.client.sAdd(key, members);
    } catch (error) {
      logger.error('Cache sAdd error:', error);
      return 0;
    }
  }

  async sRemove(key: string, ...members: string[]): Promise<number> {
    try {
      return await this.client.sRem(key, members);
    } catch (error) {
      logger.error('Cache sRemove error:', error);
      return 0;
    }
  }

  async sMembers(key: string): Promise<string[]> {
    try {
      return await this.client.sMembers(key);
    } catch (error) {
      logger.error('Cache sMembers error:', error);
      return [];
    }
  }

  async sIsMember(key: string, member: string): Promise<boolean> {
    try {
      const result = await this.client.sIsMember(key, member);
      return result === 1;
    } catch (error) {
      logger.error('Cache sIsMember error:', error);
      return false;
    }
  }
}

// Session management for games
export class GameSessionManager extends CacheManager {
  private readonly sessionPrefix = 'game_session:';
  private readonly playerPrefix = 'player_in_game:';

  async createGameSession(gameId: string, sessionData: any): Promise<boolean> {
    const key = `${this.sessionPrefix}${gameId}`;
    return await this.set(key, sessionData, 3600); // 1 hour TTL
  }

  async getGameSession(gameId: string): Promise<any | null> {
    const key = `${this.sessionPrefix}${gameId}`;
    return await this.get(key);
  }

  async updateGameSession(gameId: string, sessionData: any): Promise<boolean> {
    const key = `${this.sessionPrefix}${gameId}`;
    return await this.set(key, sessionData, 3600);
  }

  async deleteGameSession(gameId: string): Promise<boolean> {
    const key = `${this.sessionPrefix}${gameId}`;
    return await this.delete(key);
  }

  async addPlayerToGame(gameId: string, userId: string): Promise<boolean> {
    const gameKey = `${this.sessionPrefix}${gameId}:players`;
    const playerKey = `${this.playerPrefix}${userId}`;
    
    await this.sAdd(gameKey, userId);
    return await this.set(playerKey, gameId, 3600);
  }

  async removePlayerFromGame(gameId: string, userId: string): Promise<boolean> {
    const gameKey = `${this.sessionPrefix}${gameId}:players`;
    const playerKey = `${this.playerPrefix}${userId}`;
    
    await this.sRemove(gameKey, userId);
    return await this.delete(playerKey);
  }

  async getPlayersInGame(gameId: string): Promise<string[]> {
    const key = `${this.sessionPrefix}${gameId}:players`;
    return await this.sMembers(key);
  }

  async getPlayerCurrentGame(userId: string): Promise<string | null> {
    const key = `${this.playerPrefix}${userId}`;
    return await this.get(key);
  }
}

// Initialize cache managers
let cacheManager: CacheManager | null = null;
let gameSessionManager: GameSessionManager | null = null;

export function getCacheManager(): CacheManager {
  if (!cacheManager) {
    const client = getRedisClient();
    cacheManager = new CacheManager(client);
  }
  return cacheManager;
}

export function getGameSessionManager(): GameSessionManager {
  if (!gameSessionManager) {
    const client = getRedisClient();
    gameSessionManager = new GameSessionManager(client);
  }
  return gameSessionManager;
}