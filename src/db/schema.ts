import {
  pgTable,
  serial,
  text,
  boolean,
  integer,
  timestamp,
} from "drizzle-orm/pg-core";

/**
 * Daftar penyedia Private DNS rekomendasi untuk HP Android (tanpa root).
 */
export const dnsServersTable = pgTable("dns_servers", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  hostname: text("hostname").notNull(),
  description: text("description").notNull(),
  isRecommended: boolean("is_recommended").default(false).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/**
 * Kamus domain iklan, pelacak, malware, dan whitelist.
 */
export const filterDomainsTable = pgTable("filter_domains", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  domain: text("domain").notNull().unique(),
  category: text("category").notNull(), // 'ads' | 'tracker' | 'malware' | 'whitelist'
  ruleType: text("rule_type").notNull(), // 'block' | 'allow'
  notes: text("notes").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/**
 * Log hasil tes cek status proteksi dari perangkat pengguna.
 */
export const protectionChecksTable = pgTable("protection_checks", {
  id: serial("id").primaryKey(),
  checkCode: text("check_code").notNull().unique(),
  status: text("status").notNull(), // 'protected' | 'partial' | 'unprotected'
  blockedCount: integer("blocked_count").notNull(),
  totalTested: integer("total_tested").notNull(),
  deviceHint: text("device_hint").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type DnsServer = typeof dnsServersTable.$inferSelect;
export type FilterDomain = typeof filterDomainsTable.$inferSelect;
export type ProtectionCheck = typeof protectionChecksTable.$inferSelect;
