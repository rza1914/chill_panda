import { PrismaClient } from '@prisma/client';
import { logger } from '@/utils/logger';

let prisma: PrismaClient;

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

if (process.env.NODE_ENV === 'production') {
  prisma = new PrismaClient({
    log: [
      { emit: 'event', level: 'query' },
      { emit: 'event', level: 'error' },
      { emit: 'event', level: 'info' },
      { emit: 'event', level: 'warn' },
    ],
  });
} else {
  if (!global.__prisma) {
    global.__prisma = new PrismaClient({
      log: [
        { emit: 'event', level: 'query' },
        { emit: 'event', level: 'error' },
        { emit: 'event', level: 'info' },
        { emit: 'event', level: 'warn' },
      ],
    });
  }
  prisma = global.__prisma;
}

// Prisma logging events
prisma.$on('error', e => {
  logger.error('Prisma Error:', e);
});

prisma.$on('warn', e => {
  logger.warn('Prisma Warning:', e);
});

prisma.$on('info', e => {
  logger.info('Prisma Info:', e);
});

prisma.$on('query', e => {
  if (process.env.NODE_ENV === 'development') {
    logger.debug(`Query: ${e.query} - Duration: ${e.duration}ms`);
  }
});

export { prisma };

export async function connectToDatabase(): Promise<void> {
  try {
    await prisma.$connect();
    logger.info('✅ Successfully connected to database');
  } catch (error) {
    logger.error('❌ Failed to connect to database:', error);
    process.exit(1);
  }
}

export async function disconnectFromDatabase(): Promise<void> {
  try {
    await prisma.$disconnect();
    logger.info('✅ Successfully disconnected from database');
  } catch (error) {
    logger.error('❌ Error disconnecting from database:', error);
  }
}