import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import bcryptjs from "bcryptjs";
import { z } from "zod";
import { db } from "./db";
import { users as usersTable, type User } from "@shared/schema";
import { desc } from "drizzle-orm";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const wallet = await storage.getWallet(user.id);
      res.json({ ...user, wallet });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Game user creation (for agents/players not using Replit Auth)
  app.post("/api/users", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user.claims.sub;
      const currentUser = await storage.getUser(currentUserId);
      
      if (!currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'agent')) {
        return res.status(403).json({ message: "Unauthorized" });
      }

      const { username, password, role, agentId } = req.body;
      
      // Validate role permissions
      if (currentUser.role === 'agent' && role !== 'player') {
        return res.status(403).json({ message: "Agents can only create players" });
      }

      // Hash password
      const hashedPassword = await bcryptjs.hash(password, 10);
      
      const userData = {
        username,
        password: hashedPassword,
        role,
        agentId: role === 'player' ? (agentId || currentUser.id) : undefined,
      };

      const newUser = await storage.createGameUser(userData);
      
      // Log user creation
      await storage.createTransaction({
        type: 'CREATE_ACCOUNT',
        amount: '0',
        fromAccountType: currentUser.role,
        fromAccountId: currentUser.id,
        toAccountType: role,
        toAccountId: newUser.id,
        createdBy: currentUser.id,
        description: `${currentUser.role} created ${role} account: ${username}`,
      });

      res.json(newUser);
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  // Get users (agents get their players, admin gets all)
  app.get("/api/users", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user.claims.sub;
      const currentUser = await storage.getUser(currentUserId);
      
      if (!currentUser) {
        return res.status(404).json({ message: "User not found" });
      }

      let users: User[] = [];
      if (currentUser.role === 'admin') {
        // Admin sees all users - need to add this method to storage
        const dbUsers = await db.select().from(usersTable).orderBy(desc(usersTable.createdAt));
        users = dbUsers as User[];
      } else if (currentUser.role === 'agent') {
        // Agent sees their players
        users = await storage.getAgentPlayers(currentUser.id);
      }

      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // Wallet operations
  app.post("/api/wallet/operation", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user.claims.sub;
      const currentUser = await storage.getUser(currentUserId);
      
      if (!currentUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const { type, targetUserId, amount } = req.body;
      const amountNum = parseFloat(amount);

      if (amountNum <= 0) {
        return res.status(400).json({ message: "Amount must be positive" });
      }

      const targetUser = await storage.getUser(targetUserId);
      if (!targetUser) {
        return res.status(404).json({ message: "Target user not found" });
      }

      // Permission checks
      if (currentUser.role === 'agent') {
        // Agents can only manage their players
        if (targetUser.role !== 'player' || targetUser.agentId !== currentUser.id) {
          return res.status(403).json({ message: "Unauthorized" });
        }
      } else if (currentUser.role !== 'admin') {
        return res.status(403).json({ message: "Unauthorized" });
      }

      const currentWallet = await storage.getWallet(currentUser.id);
      const targetWallet = await storage.getWallet(targetUser.id);

      if (!currentWallet || !targetWallet) {
        return res.status(404).json({ message: "Wallet not found" });
      }

      if (type === 'deposit') {
        // Transfer from current user to target user
        const currentBalance = parseFloat(currentWallet.balance || '0');
        if (currentBalance < amountNum) {
          return res.status(400).json({ message: "Insufficient balance" });
        }

        const newCurrentBalance = (currentBalance - amountNum).toString();
        const newTargetBalance = (parseFloat(targetWallet.balance || '0') + amountNum).toString();

        await storage.updateWalletBalance(currentUser.id, newCurrentBalance);
        await storage.updateWalletBalance(targetUser.id, newTargetBalance);

        // Log transaction
        await storage.createTransaction({
          type: 'DEPOSIT',
          amount: amount,
          fromAccountType: currentUser.role,
          fromAccountId: currentUser.id,
          toAccountType: targetUser.role,
          toAccountId: targetUser.id,
          createdBy: currentUser.id,
          description: `Deposit to ${targetUser.username || targetUser.email}`,
        });

      } else if (type === 'withdraw') {
        // Transfer from target user to current user
        const targetBalance = parseFloat(targetWallet.balance || '0');
        if (targetBalance < amountNum) {
          return res.status(400).json({ message: "Insufficient balance in target account" });
        }

        const newTargetBalance = (targetBalance - amountNum).toString();
        const newCurrentBalance = (parseFloat(currentWallet.balance || '0') + amountNum).toString();

        await storage.updateWalletBalance(targetUser.id, newTargetBalance);
        await storage.updateWalletBalance(currentUser.id, newCurrentBalance);

        // Log transaction
        await storage.createTransaction({
          type: 'WITHDRAW',
          amount: amount,
          fromAccountType: targetUser.role,
          fromAccountId: targetUser.id,
          toAccountType: currentUser.role,
          toAccountId: currentUser.id,
          createdBy: currentUser.id,
          description: `Withdraw from ${targetUser.username || targetUser.email}`,
        });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error processing wallet operation:", error);
      res.status(500).json({ message: "Failed to process operation" });
    }
  });

  // Game settings
  app.get("/api/game-settings", isAuthenticated, async (req: any, res) => {
    try {
      const settings = await storage.getGameSettings();
      if (!settings) {
        // Return default settings
        res.json({
          rtpPercentage: '95.00',
          algorithm: 'STATIC',
          jackpotRate: '1.00'
        });
      } else {
        res.json(settings);
      }
    } catch (error) {
      console.error("Error fetching game settings:", error);
      res.status(500).json({ message: "Failed to fetch game settings" });
    }
  });

  app.post("/api/game-settings", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user.claims.sub;
      const currentUser = await storage.getUser(currentUserId);
      
      if (!currentUser || currentUser.role !== 'admin') {
        return res.status(403).json({ message: "Only admins can update game settings" });
      }

      const { rtpPercentage, algorithm, jackpotRate } = req.body;
      
      const settings = await storage.updateGameSettings({
        rtpPercentage,
        algorithm,
        jackpotRate,
      });

      res.json(settings);
    } catch (error) {
      console.error("Error updating game settings:", error);
      res.status(500).json({ message: "Failed to update game settings" });
    }
  });

  // Slot machine spin
  app.post("/api/spin", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user.claims.sub;
      const currentUser = await storage.getUser(currentUserId);
      
      if (!currentUser || currentUser.role !== 'player') {
        return res.status(403).json({ message: "Only players can spin" });
      }

      const { betAmount } = req.body;
      const betNum = parseFloat(betAmount);

      if (betNum <= 0) {
        return res.status(400).json({ message: "Bet amount must be positive" });
      }

      const wallet = await storage.getWallet(currentUser.id);
      if (!wallet) {
        return res.status(404).json({ message: "Wallet not found" });
      }

      const currentBalance = parseFloat(wallet.balance || '0');
      if (currentBalance < betNum) {
        return res.status(400).json({ message: "Insufficient balance" });
      }

      // Get game settings
      const settings = await storage.getGameSettings();
      const rtp = parseFloat(settings?.rtpPercentage || '95.00') / 100;

      // Slot machine logic
      const symbols = ['🍒', '🍋', '🍊', '🍉', '⭐', '7️⃣', '💎', '👑', '🎰'];
      const reels = Array(5).fill(0).map(() => 
        symbols[Math.floor(Math.random() * symbols.length)]
      );

      // Simple win calculation
      let winMultiplier = 0;
      const symbolCounts = reels.reduce((acc, symbol) => {
        acc[symbol] = (acc[symbol] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      // Check for wins
      Object.values(symbolCounts).forEach(count => {
        if (count >= 5) winMultiplier = 10; // Jackpot
        else if (count >= 4) winMultiplier = 5;
        else if (count >= 3) winMultiplier = 2;
      });

      // Apply RTP adjustment
      const randomFactor = Math.random();
      if (randomFactor > rtp) {
        winMultiplier = 0; // Force loss based on RTP
      }

      const winAmount = betNum * winMultiplier;
      const newBalance = currentBalance - betNum + winAmount;

      // Update wallet
      await storage.updateWalletBalance(currentUser.id, newBalance.toString());

      // Log transactions
      await storage.createTransaction({
        type: 'LOSS',
        amount: betAmount,
        fromAccountType: 'player',
        fromAccountId: currentUser.id,
        toAccountType: 'system',
        toAccountId: 'system',
        createdBy: currentUser.id,
        description: `Bet placed: ${betAmount}`,
      });

      if (winAmount > 0) {
        await storage.createTransaction({
          type: 'WIN',
          amount: winAmount.toString(),
          fromAccountType: 'system',
          fromAccountId: 'system',
          toAccountType: 'player',
          toAccountId: currentUser.id,
          createdBy: currentUser.id,
          description: `Slot win: ${winAmount}`,
        });
      }

      res.json({
        reels,
        betAmount: betNum,
        winAmount,
        newBalance,
        isWin: winAmount > 0,
      });
    } catch (error) {
      console.error("Error processing spin:", error);
      res.status(500).json({ message: "Failed to process spin" });
    }
  });

  // Transactions
  app.get("/api/transactions", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user.claims.sub;
      const currentUser = await storage.getUser(currentUserId);
      
      if (!currentUser) {
        return res.status(404).json({ message: "User not found" });
      }

      let transactions;
      if (currentUser.role === 'admin') {
        // Admin sees all transactions
        transactions = await storage.getTransactions();
      } else {
        // Others see only their transactions
        transactions = await storage.getTransactions(currentUser.id);
      }

      res.json(transactions);
    } catch (error) {
      console.error("Error fetching transactions:", error);
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  // Wallet totals (admin only)
  app.get("/api/wallet-totals", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user.claims.sub;
      const currentUser = await storage.getUser(currentUserId);
      
      if (!currentUser || currentUser.role !== 'admin') {
        return res.status(403).json({ message: "Only admins can view wallet totals" });
      }

      const totals = await storage.getWalletTotals();
      res.json(totals);
    } catch (error) {
      console.error("Error fetching wallet totals:", error);
      res.status(500).json({ message: "Failed to fetch wallet totals" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
