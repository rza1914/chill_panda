import { config } from '@/utils/config';
import { connectToDatabase, disconnectFromDatabase } from '@/database';
import { connectToRedis, disconnectFromRedis } from '@/utils/redis';

// Test database setup
beforeAll(async () => {
  // Set test environment
  process.env.NODE_ENV = 'test';
  
  // Connect to test database and Redis
  await connectToDatabase();
  await connectToRedis();
});

// Clean up after all tests
afterAll(async () => {
  // Disconnect from database and Redis
  await disconnectFromDatabase();
  await disconnectFromRedis();
});

// Set longer timeout for database operations in tests
jest.setTimeout(30000);