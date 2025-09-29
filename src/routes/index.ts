import { Router } from 'express';
import authRoutes from '@/routes/authRoutes';
import walletRoutes from '@/routes/walletRoutes';

const router = Router();

// API routes
router.use('/auth', authRoutes);
router.use('/wallet', walletRoutes);

// Health check for API routes
router.get('/', (req, res) => {
  res.json({
    success: true,
    data: {
      name: 'Chill Panda Backend API',
      version: '1.0.0',
      description: 'Backend for Chill Panda gaming platform with token economy',
      endpoints: {
        auth: '/api/auth',
        wallet: '/api/wallet',
        games: '/api/games (coming soon)',
        loans: '/api/loans (coming soon)',
      },
    },
  });
});

export default router;