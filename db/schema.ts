import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const accounts = sqliteTable("accounts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  accountName: text("account_name").notNull(),
  childName: text("child_name"),
  lowBalanceThreshold: integer("low_balance_threshold").notNull().default(500),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const transactions = sqliteTable("transactions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  accountId: integer("account_id").notNull().references(() => accounts.id),
  transactionDate: text("transaction_date").notNull(),
  type: text("type", { enum: ["topup", "deduction", "adjustment"] }).notNull(),
  amount: integer("amount").notNull(),
  note: text("note").notNull().default(""),
  source: text("source").notNull().default("admin"),
  createdBy: text("created_by").notNull().default("行政人員"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});
