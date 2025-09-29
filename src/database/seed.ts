import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  console.log('🌱 Starting database seeding...');

  // Create test users
  const hashedPassword = await bcrypt.hash('password123', 10);
  
  const testUsers = await Promise.all([
    prisma.user.upsert({
      where: { email: 'admin@chillpanda.local' },
      update: {},
      create: {
        email: 'admin@chillpanda.local',
        username: 'admin',
        passwordHash: hashedPassword,
        kycStatus: 'VERIFIED',
        wallet: {
          create: {
            chillBalance: 10000,
            bambooBalance: 5000,
            creditScore: 850,
          },
        },
      },
    }),
    
    prisma.user.upsert({
      where: { email: 'player1@chillpanda.local' },
      update: {},
      create: {
        email: 'player1@chillpanda.local',
        username: 'player1',
        passwordHash: hashedPassword,
        kycStatus: 'VERIFIED',
        wallet: {
          create: {
            chillBalance: 1000,
            bambooBalance: 500,
            creditScore: 720,
          },
        },
      },
    }),
    
    prisma.user.upsert({
      where: { email: 'player2@chillpanda.local' },
      update: {},
      create: {
        email: 'player2@chillpanda.local',
        username: 'player2',
        passwordHash: hashedPassword,
        kycStatus: 'VERIFIED',
        wallet: {
          create: {
            chillBalance: 800,
            bambooBalance: 300,
            creditScore: 680,
          },
        },
      },
    }),
  ]);

  console.log(`✅ Created ${testUsers.length} test users`);

  // Create sample transactions
  for (const user of testUsers) {
    await prisma.transaction.create({
      data: {
        userId: user.id,
        type: 'TOKEN_PURCHASE',
        amountChill: user.wallet?.chillBalance || 0,
        description: 'Initial token purchase',
      },
    });
  }

  console.log('✅ Created sample transactions');
  console.log('🎉 Database seeding completed successfully!');
}

main()
  .catch(e => {
    console.error('❌ Database seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });