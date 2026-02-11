import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, "..", "..", "data", "back-in-stock.db");

// Ensure data directory exists
import fs from "fs";
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(dbPath);

// Enable WAL mode for better concurrency
db.pragma("journal_mode = WAL");

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS shops (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shop_domain TEXT UNIQUE NOT NULL,
    access_token TEXT,
    email_settings TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS waitlist_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shop_domain TEXT NOT NULL,
    product_id TEXT NOT NULL,
    variant_id TEXT NOT NULL,
    product_title TEXT,
    variant_title TEXT,
    product_image TEXT,
    customer_email TEXT NOT NULL,
    notified_at DATETIME,
    converted_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(shop_domain, variant_id, customer_email)
  );

  CREATE TABLE IF NOT EXISTS notification_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shop_domain TEXT NOT NULL,
    waitlist_entry_id INTEGER,
    variant_id TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    status TEXT NOT NULL,
    error_message TEXT,
    sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (waitlist_entry_id) REFERENCES waitlist_entries(id)
  );

  CREATE TABLE IF NOT EXISTS analytics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shop_domain TEXT NOT NULL,
    event_type TEXT NOT NULL,
    product_id TEXT,
    variant_id TEXT,
    customer_email TEXT,
    metadata TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_waitlist_shop ON waitlist_entries(shop_domain);
  CREATE INDEX IF NOT EXISTS idx_waitlist_variant ON waitlist_entries(variant_id);
  CREATE INDEX IF NOT EXISTS idx_waitlist_notified ON waitlist_entries(notified_at);
  CREATE INDEX IF NOT EXISTS idx_analytics_shop ON analytics(shop_domain);
  CREATE INDEX IF NOT EXISTS idx_analytics_event ON analytics(event_type);
`);

export default db;

// Type definitions
export interface WaitlistEntry {
  id: number;
  shop_domain: string;
  product_id: string;
  variant_id: string;
  product_title: string | null;
  variant_title: string | null;
  product_image: string | null;
  customer_email: string;
  notified_at: string | null;
  converted_at: string | null;
  created_at: string;
}

export interface NotificationLog {
  id: number;
  shop_domain: string;
  waitlist_entry_id: number | null;
  variant_id: string;
  customer_email: string;
  status: string;
  error_message: string | null;
  sent_at: string;
}

export interface AnalyticsEvent {
  id: number;
  shop_domain: string;
  event_type: string;
  product_id: string | null;
  variant_id: string | null;
  customer_email: string | null;
  metadata: string | null;
  created_at: string;
}

export interface Shop {
  id: number;
  shop_domain: string;
  access_token: string | null;
  email_settings: string | null;
  created_at: string;
  updated_at: string;
}
