import winston from 'winston';
import { config } from '@/utils/config';

const { combine, timestamp, errors, json, simple, colorize, printf } = winston.format;

const customFormat = printf(({ level, message, timestamp, stack }) => {
  return `${timestamp} [${level}]: ${stack || message}`;
});

const createLogger = (): winston.Logger => {
  const isProduction = config.nodeEnv === 'production';
  const logLevel = process.env.LOG_LEVEL || (isProduction ? 'info' : 'debug');

  const transports: winston.transport[] = [];

  if (isProduction) {
    transports.push(
      new winston.transports.File({
        filename: 'logs/error.log',
        level: 'error',
        format: combine(timestamp(), errors({ stack: true }), json()),
      }),
      new winston.transports.File({
        filename: 'logs/combined.log',
        format: combine(timestamp(), errors({ stack: true }), json()),
      })
    );
  } else {
    transports.push(
      new winston.transports.Console({
        format: combine(
          colorize(),
          timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
          errors({ stack: true }),
          customFormat
        ),
      })
    );
  }

  return winston.createLogger({
    level: logLevel,
    format: combine(timestamp(), errors({ stack: true })),
    transports,
    exitOnError: false,
  });
};

export const logger = createLogger();

// Request logger for Express
export const requestLogger = winston.createLogger({
  level: 'info',
  format: combine(timestamp(), json()),
  transports: [
    new winston.transports.Console({
      format: combine(
        colorize(),
        simple()
      ),
    }),
  ],
});