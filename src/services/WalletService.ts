import { WalletRepository } from '@/repositories/WalletRepository';
import { TransactionService } from '@/services/TransactionService';
import { UserService } from '@/services/UserService';
import { ApiError, WalletBalance } from '@/types';
import { logger } from '@/utils/logger';
import { getCacheManager } from '@/utils/redis';

export class WalletService {
  private readonly walletRepository: WalletRepository;
  private readonly transactionService: TransactionService;
  private readonly userService: UserService;
  private readonly cacheManager = getCacheManager();

  constructor() {
    this.walletRepository = new WalletRepository();
    this.transactionService = new TransactionService();
    this.userService = new UserService();
  }

  async getWalletBalance(userId: string): Promise<WalletBalance> {
    const wallet = await this.walletRepository.findByUserId(userId);
    if (!wallet) {
      throw new ApiError(404, 'Wallet not found', 'WALLET_NOT_FOUND');
    }

    return {
      chillBalance: wallet.chillBalance.toString(),
      bambooBalance: wallet.bambooBalance.toString(),
      stakedChill: wallet.stakedChill.toString(),
      creditScore: wallet.creditScore,
    };
  }

  async purchaseTokens(
    userId: string,
    amount: number,
    tokenType: 'CHILL' | 'BAMBOO'
  ): Promise<WalletBalance> {
    logger.info('Token purchase request:', { userId, amount, tokenType });

    // Validate amount
    if (amount <= 0) {
      throw new ApiError(400, 'Purchase amount must be positive', 'INVALID_AMOUNT');
    }

    if (amount > 10000) {
      throw new ApiError(400, 'Purchase amount exceeds maximum limit', 'AMOUNT_TOO_LARGE');
    }

    // Verify user exists and is active
    const user = await this.userService.findUserById(userId);
    if (!user.isActive) {
      throw new ApiError(403, 'Account is deactivated', 'ACCOUNT_DEACTIVATED');
    }

    // Update wallet balance
    const chillAmount = tokenType === 'CHILL' ? amount : 0;
    const bambooAmount = tokenType === 'BAMBOO' ? amount : 0;

    const updatedWallet = await this.walletRepository.updateBalance(
      userId,
      chillAmount,
      bambooAmount
    );

    // Record transaction
    await this.transactionService.createTransaction({
      userId,
      type: 'TOKEN_PURCHASE',
      amountChill: chillAmount,
      amountBamboo: bambooAmount,
      description: `Purchased ${amount} ${tokenType} tokens`,
    });

    // Clear wallet cache
    await this.clearWalletCache(userId);

    logger.info('Token purchase completed:', { userId, amount, tokenType });

    return {
      chillBalance: updatedWallet.chillBalance.toString(),
      bambooBalance: updatedWallet.bambooBalance.toString(),
      stakedChill: updatedWallet.stakedChill.toString(),
      creditScore: updatedWallet.creditScore,
    };
  }

  async stakeTokens(userId: string, amount: number): Promise<WalletBalance> {
    logger.info('Token staking request:', { userId, amount });

    // Validate amount
    if (amount <= 0) {
      throw new ApiError(400, 'Stake amount must be positive', 'INVALID_AMOUNT');
    }

    // Check if user has sufficient balance
    const wallet = await this.walletRepository.findByUserId(userId);
    if (!wallet) {
      throw new ApiError(404, 'Wallet not found', 'WALLET_NOT_FOUND');
    }

    if (Number(wallet.chillBalance) < amount) {
      throw new ApiError(400, 'Insufficient CHILL balance', 'INSUFFICIENT_BALANCE');
    }

    // Perform staking
    const updatedWallet = await this.walletRepository.stake(userId, amount);

    // Record transaction
    await this.transactionService.createTransaction({
      userId,
      type: 'STAKE',
      amountChill: -amount, // Negative because tokens are being staked (removed from liquid balance)
      description: `Staked ${amount} CHILL tokens`,
    });

    // Clear wallet cache
    await this.clearWalletCache(userId);

    // Update credit score (staking improves credit score)
    const newCreditScore = Math.min(wallet.creditScore + Math.floor(amount / 100), 850);
    if (newCreditScore > wallet.creditScore) {
      await this.walletRepository.updateCreditScore(userId, newCreditScore);
    }

    logger.info('Token staking completed:', { userId, amount });

    return {
      chillBalance: updatedWallet.chillBalance.toString(),
      bambooBalance: updatedWallet.bambooBalance.toString(),
      stakedChill: updatedWallet.stakedChill.toString(),
      creditScore: newCreditScore,
    };
  }

  async unstakeTokens(userId: string, amount: number): Promise<WalletBalance> {
    logger.info('Token unstaking request:', { userId, amount });

    // Validate amount
    if (amount <= 0) {
      throw new ApiError(400, 'Unstake amount must be positive', 'INVALID_AMOUNT');
    }

    // Check if user has sufficient staked balance
    const wallet = await this.walletRepository.findByUserId(userId);
    if (!wallet) {
      throw new ApiError(404, 'Wallet not found', 'WALLET_NOT_FOUND');
    }

    if (Number(wallet.stakedChill) < amount) {
      throw new ApiError(400, 'Insufficient staked CHILL balance', 'INSUFFICIENT_STAKED_BALANCE');
    }

    // Perform unstaking
    const updatedWallet = await this.walletRepository.unstake(userId, amount);

    // Record transaction
    await this.transactionService.createTransaction({
      userId,
      type: 'UNSTAKE',
      amountChill: amount, // Positive because tokens are being returned to liquid balance
      description: `Unstaked ${amount} CHILL tokens`,
    });

    // Clear wallet cache
    await this.clearWalletCache(userId);

    logger.info('Token unstaking completed:', { userId, amount });

    return {
      chillBalance: updatedWallet.chillBalance.toString(),
      bambooBalance: updatedWallet.bambooBalance.toString(),
      stakedChill: updatedWallet.stakedChill.toString(),
      creditScore: updatedWallet.creditScore,
    };
  }

  async transferTokens(
    fromUserId: string,
    toUserId: string,
    amount: number,
    tokenType: 'CHILL' | 'BAMBOO'
  ): Promise<{ senderBalance: WalletBalance; recipientBalance: WalletBalance }> {
    logger.info('Token transfer request:', { fromUserId, toUserId, amount, tokenType });

    // Validate amount
    if (amount <= 0) {
      throw new ApiError(400, 'Transfer amount must be positive', 'INVALID_AMOUNT');
    }

    // Validate users
    if (fromUserId === toUserId) {
      throw new ApiError(400, 'Cannot transfer to yourself', 'INVALID_RECIPIENT');
    }

    // Verify both users exist and are active
    const [sender, recipient] = await Promise.all([
      this.userService.findUserById(fromUserId),
      this.userService.findUserById(toUserId),
    ]);

    if (!sender.isActive) {
      throw new ApiError(403, 'Sender account is deactivated', 'SENDER_ACCOUNT_DEACTIVATED');
    }

    if (!recipient.isActive) {
      throw new ApiError(403, 'Recipient account is deactivated', 'RECIPIENT_ACCOUNT_DEACTIVATED');
    }

    // Perform transfer
    const { fromWallet, toWallet } = await this.walletRepository.transfer(
      fromUserId,
      toUserId,
      amount,
      tokenType
    );

    // Record transactions for both users
    const transferAmount = tokenType === 'CHILL' ? amount : 0;
    const transferBamboo = tokenType === 'BAMBOO' ? amount : 0;

    await Promise.all([
      this.transactionService.createTransaction({
        userId: fromUserId,
        type: 'PURCHASE', // Using PURCHASE as general debit transaction
        amountChill: -transferAmount,
        amountBamboo: -transferBamboo,
        description: `Transferred ${amount} ${tokenType} to ${recipient.username || recipient.email}`,
      }),
      this.transactionService.createTransaction({
        userId: toUserId,
        type: 'PURCHASE', // Using PURCHASE as general credit transaction
        amountChill: transferAmount,
        amountBamboo: transferBamboo,
        description: `Received ${amount} ${tokenType} from ${sender.username || sender.email}`,
      }),
    ]);

    // Clear wallet caches
    await Promise.all([
      this.clearWalletCache(fromUserId),
      this.clearWalletCache(toUserId),
    ]);

    logger.info('Token transfer completed:', { fromUserId, toUserId, amount, tokenType });

    return {
      senderBalance: {
        chillBalance: fromWallet.chillBalance.toString(),
        bambooBalance: fromWallet.bambooBalance.toString(),
        stakedChill: fromWallet.stakedChill.toString(),
        creditScore: fromWallet.creditScore,
      },
      recipientBalance: {
        chillBalance: toWallet.chillBalance.toString(),
        bambooBalance: toWallet.bambooBalance.toString(),
        stakedChill: toWallet.stakedChill.toString(),
        creditScore: toWallet.creditScore,
      },
    };
  }

  async getTokenStats(): Promise<{
    totalChill: string;
    totalBamboo: string;
    totalStaked: string;
    totalUsers: number;
  }> {
    const [tokenSupply, userCount] = await Promise.all([
      this.walletRepository.getTotalTokenSupply(),
      this.userService.searchUsers('', { page: 1, limit: 1 }),
    ]);

    return {
      totalChill: tokenSupply.totalChill.toString(),
      totalBamboo: tokenSupply.totalBamboo.toString(),
      totalStaked: tokenSupply.totalStaked.toString(),
      totalUsers: userCount.total,
    };
  }

  async getTopHolders(tokenType: 'CHILL' | 'BAMBOO', limit = 10): Promise<Array<{
    userId: string;
    username: string | null;
    balance: string;
  }>> {
    const holders = await this.walletRepository.getTopHolders(tokenType, limit);
    
    return holders.map(holder => ({
      userId: holder.userId,
      username: holder.username,
      balance: holder.balance.toString(),
    }));
  }

  async processGameWinning(
    winnerId: string,
    loserId: string,
    stakeAmount: number
  ): Promise<void> {
    logger.info('Processing game winning:', { winnerId, loserId, stakeAmount });

    // Winner gets the stake amount, loser loses it
    await Promise.all([
      this.walletRepository.updateBalance(winnerId, stakeAmount, 0),
      this.walletRepository.updateBalance(loserId, -stakeAmount, 0),
    ]);

    // Record transactions
    await Promise.all([
      this.transactionService.createTransaction({
        userId: winnerId,
        type: 'GAME_WIN',
        amountChill: stakeAmount,
        description: `Won game - earned ${stakeAmount} CHILL`,
      }),
      this.transactionService.createTransaction({
        userId: loserId,
        type: 'GAME_LOSE',
        amountChill: -stakeAmount,
        description: `Lost game - lost ${stakeAmount} CHILL`,
      }),
    ]);

    // Clear wallet caches
    await Promise.all([
      this.clearWalletCache(winnerId),
      this.clearWalletCache(loserId),
    ]);

    logger.info('Game winning processed:', { winnerId, loserId, stakeAmount });
  }

  async processLoanDisbursement(
    borrowerId: string,
    loanAmount: number,
    collateralAmount: number,
    loanId: string
  ): Promise<void> {
    logger.info('Processing loan disbursement:', { borrowerId, loanAmount, collateralAmount });

    // Lock collateral (move from liquid to staked) and add loan amount to BAMBOO balance
    await Promise.all([
      this.walletRepository.stake(borrowerId, collateralAmount),
      this.walletRepository.updateBalance(borrowerId, 0, loanAmount),
    ]);

    // Record transaction
    await this.transactionService.createTransaction({
      userId: borrowerId,
      type: 'LOAN_DISBURSED',
      amountBamboo: loanAmount,
      amountChill: -collateralAmount, // Negative because collateral is locked
      referenceId: loanId,
      description: `Loan disbursed - received ${loanAmount} BAMBOO, locked ${collateralAmount} CHILL as collateral`,
    });

    // Clear wallet cache
    await this.clearWalletCache(borrowerId);

    logger.info('Loan disbursement processed:', { borrowerId, loanAmount, collateralAmount });
  }

  async processLoanRepayment(
    borrowerId: string,
    loanAmount: number,
    collateralAmount: number,
    loanId: string
  ): Promise<void> {
    logger.info('Processing loan repayment:', { borrowerId, loanAmount, collateralAmount });

    // Deduct loan amount from BAMBOO balance and unlock collateral
    await Promise.all([
      this.walletRepository.updateBalance(borrowerId, 0, -loanAmount),
      this.walletRepository.unstake(borrowerId, collateralAmount),
    ]);

    // Record transaction
    await this.transactionService.createTransaction({
      userId: borrowerId,
      type: 'LOAN_REPAID',
      amountBamboo: -loanAmount,
      amountChill: collateralAmount, // Positive because collateral is unlocked
      referenceId: loanId,
      description: `Loan repaid - paid ${loanAmount} BAMBOO, unlocked ${collateralAmount} CHILL collateral`,
    });

    // Clear wallet cache
    await this.clearWalletCache(borrowerId);

    // Improve credit score for successful repayment
    const wallet = await this.walletRepository.findByUserId(borrowerId);
    if (wallet) {
      const newCreditScore = Math.min(wallet.creditScore + 10, 850);
      await this.walletRepository.updateCreditScore(borrowerId, newCreditScore);
    }

    logger.info('Loan repayment processed:', { borrowerId, loanAmount, collateralAmount });
  }

  private async clearWalletCache(userId: string): Promise<void> {
    await this.cacheManager.delete(`wallet:${userId}`);
  }
}