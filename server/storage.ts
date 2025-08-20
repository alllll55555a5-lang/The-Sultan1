import {
  users,
  wallets,
  transactions,
  gameSettings,
  type User,
  type UpsertUser,
  type Wallet,
  type InsertWallet,
  type Transaction,
  type InsertTransaction,
  type GameSettings,
  type InsertGameSettings,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql } from "drizzle-orm";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Game-specific user operations
  createGameUser(userData: Omit<UpsertUser, 'email' | 'firstName' | 'lastName' | 'profileImageUrl'>): Promise<User>;
  getAgentPlayers(agentId: string): Promise<User[]>;
  
  // Wallet operations
  getWallet(userId: string): Promise<Wallet | undefined>;
  createWallet(walletData: InsertWallet): Promise<Wallet>;
  updateWalletBalance(userId: string, newBalance: string): Promise<void>;
  
  // Transaction operations
  createTransaction(transactionData: InsertTransaction): Promise<Transaction>;
  getTransactions(userId?: string, limit?: number): Promise<Transaction[]>;
  
  // Game settings operations
  getGameSettings(): Promise<GameSettings | undefined>;
  updateGameSettings(settingsData: InsertGameSettings): Promise<GameSettings>;
  
  // Statistics
  getWalletTotals(): Promise<{
    adminTotal: string;
    agentTotal: string;
    playerTotal: string;
    profitTotal: string;
  }>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id));
    return result[0] as User | undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username));
    return result[0] as User | undefined;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const result = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return result[0] as User;
  }

  async createGameUser(userData: Omit<UpsertUser, 'email' | 'firstName' | 'lastName' | 'profileImageUrl'>): Promise<User> {
    const result = await db
      .insert(users)
      .values(userData)
      .returning();
    
    const user = result[0] as User;
    // Create wallet for the new user
    await this.createWallet({ userId: user.id });
    
    return user;
  }

  async getAgentPlayers(agentId: string): Promise<User[]> {
    const result = await db
      .select()
      .from(users)
      .where(and(eq(users.agentId, agentId), eq(users.role, 'player')));
    return result as User[];
  }

  async getWallet(userId: string): Promise<Wallet | undefined> {
    const [wallet] = await db
      .select()
      .from(wallets)
      .where(eq(wallets.userId, userId));
    return wallet;
  }

  async createWallet(walletData: InsertWallet): Promise<Wallet> {
    const [wallet] = await db
      .insert(wallets)
      .values(walletData)
      .returning();
    return wallet;
  }

  async updateWalletBalance(userId: string, newBalance: string): Promise<void> {
    await db
      .update(wallets)
      .set({ 
        balance: newBalance, 
        updatedAt: new Date() 
      })
      .where(eq(wallets.userId, userId));
  }

  async createTransaction(transactionData: InsertTransaction): Promise<Transaction> {
    const [transaction] = await db
      .insert(transactions)
      .values(transactionData)
      .returning();
    return transaction;
  }

  async getTransactions(userId?: string, limit: number = 50): Promise<Transaction[]> {
    let query = db
      .select()
      .from(transactions)
      .orderBy(desc(transactions.createdAt))
      .limit(limit);

    if (userId) {
      query = query.where(
        sql`${transactions.fromAccountId} = ${userId} OR ${transactions.toAccountId} = ${userId}`
      ) as typeof query;
    }

    return await query;
  }

  async getGameSettings(): Promise<GameSettings | undefined> {
    const [settings] = await db
      .select()
      .from(gameSettings)
      .orderBy(desc(gameSettings.updatedAt))
      .limit(1);
    return settings;
  }

  async updateGameSettings(settingsData: InsertGameSettings): Promise<GameSettings> {
    // Get existing settings or create new one
    const existing = await this.getGameSettings();
    
    if (existing) {
      const [updated] = await db
        .update(gameSettings)
        .set({ ...settingsData, updatedAt: new Date() })
        .where(eq(gameSettings.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(gameSettings)
        .values(settingsData)
        .returning();
      return created;
    }
  }

  async getWalletTotals(): Promise<{
    adminTotal: string;
    agentTotal: string;
    playerTotal: string;
    profitTotal: string;
  }> {
    const adminTotal = await db
      .select({ total: sql<string>`COALESCE(SUM(${wallets.balance}), 0)` })
      .from(wallets)
      .innerJoin(users, eq(wallets.userId, users.id))
      .where(eq(users.role, 'admin'));

    const agentTotal = await db
      .select({ total: sql<string>`COALESCE(SUM(${wallets.balance}), 0)` })
      .from(wallets)
      .innerJoin(users, eq(wallets.userId, users.id))
      .where(eq(users.role, 'agent'));

    const playerTotal = await db
      .select({ total: sql<string>`COALESCE(SUM(${wallets.balance}), 0)` })
      .from(wallets)
      .innerJoin(users, eq(wallets.userId, users.id))
      .where(eq(users.role, 'player'));

    // Calculate profit from transaction history (wins vs losses)
    const profitData = await db
      .select({
        wins: sql<string>`COALESCE(SUM(CASE WHEN ${transactions.type} = 'WIN' THEN ${transactions.amount} ELSE 0 END), 0)`,
        losses: sql<string>`COALESCE(SUM(CASE WHEN ${transactions.type} = 'LOSS' THEN ${transactions.amount} ELSE 0 END), 0)`,
      })
      .from(transactions);

    const wins = parseFloat(profitData[0]?.wins || '0');
    const losses = parseFloat(profitData[0]?.losses || '0');
    const profitTotal = (losses - wins).toString();

    return {
      adminTotal: adminTotal[0]?.total || '0',
      agentTotal: agentTotal[0]?.total || '0',
      playerTotal: playerTotal[0]?.total || '0',
      profitTotal,
    };
  }
}

export const storage = new DatabaseStorage();
