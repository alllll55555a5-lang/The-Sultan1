import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  decimal,
  integer,
  text,
  pgEnum,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User role enum
export const userRoleEnum = pgEnum('user_role', ['admin', 'agent', 'player']);

// Transaction type enum
export const transactionTypeEnum = pgEnum('transaction_type', [
  'CREATE_ACCOUNT',
  'DEPOSIT', 
  'WITHDRAW',
  'WIN',
  'LOSS',
  'ADMIN_ADJUST',
  'AGENT_ADJUST'
]);

// Algorithm enum
export const algorithmEnum = pgEnum('algorithm', ['STATIC', 'DYNAMIC']);

// User storage table.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  username: varchar("username").unique(), // Not required for Replit Auth users
  password: varchar("password"), // Not required for Replit Auth users
  role: userRoleEnum("role").notNull().default('player'),
  agentId: varchar("agent_id"), // Will be set later due to circular reference
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Wallets table
export const wallets = pgTable("wallets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  balance: decimal("balance", { precision: 18, scale: 2 }).default('0'),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Transactions table
export const transactions = pgTable("transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: transactionTypeEnum("type").notNull(),
  amount: decimal("amount", { precision: 18, scale: 2 }).notNull(),
  fromAccountType: varchar("from_account_type"),
  fromAccountId: varchar("from_account_id"),
  toAccountType: varchar("to_account_type"),
  toAccountId: varchar("to_account_id"),
  createdBy: varchar("created_by").references(() => users.id),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Game settings table
export const gameSettings = pgTable("game_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  rtpPercentage: decimal("rtp_percentage", { precision: 5, scale: 2 }).default('95.00'),
  algorithm: algorithmEnum("algorithm").default('STATIC'),
  jackpotRate: decimal("jackpot_rate", { precision: 5, scale: 2 }).default('1.00'),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  wallet: one(wallets),
  agent: one(users, {
    fields: [users.agentId],
    references: [users.id],
  }),
  players: many(users),
  transactions: many(transactions, { relationName: "userTransactions" }),
}));

export const walletsRelations = relations(wallets, ({ one }) => ({
  user: one(users, {
    fields: [wallets.userId],
    references: [users.id],
  }),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  creator: one(users, {
    fields: [transactions.createdBy],
    references: [users.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertWalletSchema = createInsertSchema(wallets).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  createdAt: true,
});

export const insertGameSettingsSchema = createInsertSchema(gameSettings).omit({
  id: true,
  updatedAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Wallet = typeof wallets.$inferSelect;
export type InsertWallet = z.infer<typeof insertWalletSchema>;
export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type GameSettings = typeof gameSettings.$inferSelect;
export type InsertGameSettings = z.infer<typeof insertGameSettingsSchema>;
