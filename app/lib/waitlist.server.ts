import db, { WaitlistEntry, NotificationLog } from "./db.server";

export function addToWaitlist(entry: {
  shopDomain: string;
  productId: string;
  variantId: string;
  productTitle?: string;
  variantTitle?: string;
  productImage?: string;
  customerEmail: string;
}): WaitlistEntry | null {
  const stmt = db.prepare(`
    INSERT INTO waitlist_entries (
      shop_domain, product_id, variant_id, product_title, variant_title, product_image, customer_email
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(shop_domain, variant_id, customer_email) DO UPDATE SET
      product_title = excluded.product_title,
      variant_title = excluded.variant_title,
      product_image = excluded.product_image
    RETURNING *
  `);

  try {
    const result = stmt.get(
      entry.shopDomain,
      entry.productId,
      entry.variantId,
      entry.productTitle || null,
      entry.variantTitle || null,
      entry.productImage || null,
      entry.customerEmail
    ) as WaitlistEntry;

    // Log analytics event
    logAnalyticsEvent({
      shopDomain: entry.shopDomain,
      eventType: "waitlist_signup",
      productId: entry.productId,
      variantId: entry.variantId,
      customerEmail: entry.customerEmail,
    });

    return result;
  } catch (error) {
    console.error("Error adding to waitlist:", error);
    return null;
  }
}

export function getWaitlistByShop(shopDomain: string): WaitlistEntry[] {
  const stmt = db.prepare(`
    SELECT * FROM waitlist_entries 
    WHERE shop_domain = ? 
    ORDER BY created_at DESC
  `);
  return stmt.all(shopDomain) as WaitlistEntry[];
}

export function getWaitlistByVariant(
  shopDomain: string,
  variantId: string
): WaitlistEntry[] {
  const stmt = db.prepare(`
    SELECT * FROM waitlist_entries 
    WHERE shop_domain = ? AND variant_id = ? AND notified_at IS NULL
    ORDER BY created_at ASC
  `);
  return stmt.all(shopDomain, variantId) as WaitlistEntry[];
}

export function getWaitlistStats(shopDomain: string) {
  const totalSignups = db
    .prepare(
      `SELECT COUNT(*) as count FROM waitlist_entries WHERE shop_domain = ?`
    )
    .get(shopDomain) as { count: number };

  const pendingNotifications = db
    .prepare(
      `SELECT COUNT(*) as count FROM waitlist_entries WHERE shop_domain = ? AND notified_at IS NULL`
    )
    .get(shopDomain) as { count: number };

  const sentNotifications = db
    .prepare(
      `SELECT COUNT(*) as count FROM notification_logs WHERE shop_domain = ? AND status = 'sent'`
    )
    .get(shopDomain) as { count: number };

  const conversions = db
    .prepare(
      `SELECT COUNT(*) as count FROM waitlist_entries WHERE shop_domain = ? AND converted_at IS NOT NULL`
    )
    .get(shopDomain) as { count: number };

  const topProducts = db
    .prepare(
      `
    SELECT 
      product_id, 
      product_title, 
      product_image,
      COUNT(*) as waitlist_count,
      SUM(CASE WHEN notified_at IS NULL THEN 1 ELSE 0 END) as pending_count
    FROM waitlist_entries 
    WHERE shop_domain = ?
    GROUP BY product_id
    ORDER BY waitlist_count DESC
    LIMIT 10
  `
    )
    .all(shopDomain);

  return {
    totalSignups: totalSignups.count,
    pendingNotifications: pendingNotifications.count,
    sentNotifications: sentNotifications.count,
    conversions: conversions.count,
    conversionRate:
      sentNotifications.count > 0
        ? ((conversions.count / sentNotifications.count) * 100).toFixed(1)
        : "0",
    topProducts,
  };
}

export function getProductWaitlist(shopDomain: string, productId: string) {
  const entries = db
    .prepare(
      `
    SELECT * FROM waitlist_entries 
    WHERE shop_domain = ? AND product_id = ?
    ORDER BY created_at DESC
  `
    )
    .all(shopDomain, productId) as WaitlistEntry[];

  const stats = db
    .prepare(
      `
    SELECT 
      variant_id,
      variant_title,
      COUNT(*) as total,
      SUM(CASE WHEN notified_at IS NULL THEN 1 ELSE 0 END) as pending
    FROM waitlist_entries 
    WHERE shop_domain = ? AND product_id = ?
    GROUP BY variant_id
  `
    )
    .all(shopDomain, productId);

  return { entries, stats };
}

export function markAsNotified(entryIds: number[]): void {
  const stmt = db.prepare(`
    UPDATE waitlist_entries 
    SET notified_at = CURRENT_TIMESTAMP 
    WHERE id = ?
  `);

  const transaction = db.transaction((ids: number[]) => {
    for (const id of ids) {
      stmt.run(id);
    }
  });

  transaction(entryIds);
}

export function markAsConverted(
  shopDomain: string,
  variantId: string,
  customerEmail: string
): void {
  db.prepare(
    `
    UPDATE waitlist_entries 
    SET converted_at = CURRENT_TIMESTAMP 
    WHERE shop_domain = ? AND variant_id = ? AND customer_email = ?
  `
  ).run(shopDomain, variantId, customerEmail);

  logAnalyticsEvent({
    shopDomain,
    eventType: "conversion",
    variantId,
    customerEmail,
  });
}

export function logNotification(log: {
  shopDomain: string;
  waitlistEntryId?: number;
  variantId: string;
  customerEmail: string;
  status: "sent" | "failed";
  errorMessage?: string;
}): void {
  db.prepare(
    `
    INSERT INTO notification_logs (
      shop_domain, waitlist_entry_id, variant_id, customer_email, status, error_message
    ) VALUES (?, ?, ?, ?, ?, ?)
  `
  ).run(
    log.shopDomain,
    log.waitlistEntryId || null,
    log.variantId,
    log.customerEmail,
    log.status,
    log.errorMessage || null
  );
}

export function logAnalyticsEvent(event: {
  shopDomain: string;
  eventType: string;
  productId?: string;
  variantId?: string;
  customerEmail?: string;
  metadata?: Record<string, unknown>;
}): void {
  db.prepare(
    `
    INSERT INTO analytics (
      shop_domain, event_type, product_id, variant_id, customer_email, metadata
    ) VALUES (?, ?, ?, ?, ?, ?)
  `
  ).run(
    event.shopDomain,
    event.eventType,
    event.productId || null,
    event.variantId || null,
    event.customerEmail || null,
    event.metadata ? JSON.stringify(event.metadata) : null
  );
}

export function getAnalytics(shopDomain: string, days: number = 30) {
  const signupsByDay = db
    .prepare(
      `
    SELECT 
      DATE(created_at) as date,
      COUNT(*) as count
    FROM waitlist_entries
    WHERE shop_domain = ? AND created_at >= datetime('now', '-' || ? || ' days')
    GROUP BY DATE(created_at)
    ORDER BY date ASC
  `
    )
    .all(shopDomain, days);

  const notificationsByDay = db
    .prepare(
      `
    SELECT 
      DATE(sent_at) as date,
      COUNT(*) as count
    FROM notification_logs
    WHERE shop_domain = ? AND sent_at >= datetime('now', '-' || ? || ' days') AND status = 'sent'
    GROUP BY DATE(sent_at)
    ORDER BY date ASC
  `
    )
    .all(shopDomain, days);

  const conversionsByDay = db
    .prepare(
      `
    SELECT 
      DATE(converted_at) as date,
      COUNT(*) as count
    FROM waitlist_entries
    WHERE shop_domain = ? AND converted_at >= datetime('now', '-' || ? || ' days')
    GROUP BY DATE(converted_at)
    ORDER BY date ASC
  `
    )
    .all(shopDomain, days);

  return {
    signupsByDay,
    notificationsByDay,
    conversionsByDay,
  };
}

export function deleteWaitlistEntry(id: number): boolean {
  const result = db
    .prepare(`DELETE FROM waitlist_entries WHERE id = ?`)
    .run(id);
  return result.changes > 0;
}
