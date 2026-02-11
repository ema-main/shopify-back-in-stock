import { json, type ActionFunctionArgs } from "@remix-run/node";
import crypto from "crypto";
import { getWaitlistByVariant, logAnalyticsEvent } from "~/lib/waitlist.server";
import { sendBulkNotifications } from "~/lib/email.server";

// Verify Shopify webhook signature
function verifyWebhook(
  body: string,
  signature: string | null,
  secret: string
): boolean {
  if (!signature) return false;
  
  const hmac = crypto
    .createHmac("sha256", secret)
    .update(body, "utf8")
    .digest("base64");
  
  return crypto.timingSafeEqual(Buffer.from(hmac), Buffer.from(signature));
}

export async function action({ request }: ActionFunctionArgs) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-shopify-hmac-sha256");
  const topic = request.headers.get("x-shopify-topic");
  const shopDomain = request.headers.get("x-shopify-shop-domain");

  // Verify webhook (skip in development)
  const webhookSecret = process.env.SHOPIFY_WEBHOOK_SECRET || "";
  if (webhookSecret && !verifyWebhook(rawBody, signature, webhookSecret)) {
    console.error("Invalid webhook signature");
    return json({ error: "Invalid signature" }, { status: 401 });
  }

  if (!shopDomain) {
    return json({ error: "Missing shop domain" }, { status: 400 });
  }

  try {
    const payload = JSON.parse(rawBody);

    switch (topic) {
      case "inventory_levels/update":
        await handleInventoryUpdate(shopDomain, payload);
        break;

      case "products/update":
        await handleProductUpdate(shopDomain, payload);
        break;

      default:
        console.log(`Unhandled webhook topic: ${topic}`);
    }

    return json({ success: true });
  } catch (error) {
    console.error("Webhook processing error:", error);
    return json({ error: "Processing failed" }, { status: 500 });
  }
}

async function handleInventoryUpdate(
  shopDomain: string,
  payload: {
    inventory_item_id: number;
    available: number;
    location_id: number;
  }
) {
  const { inventory_item_id, available } = payload;

  // Log the event
  logAnalyticsEvent({
    shopDomain,
    eventType: "inventory_update",
    metadata: {
      inventory_item_id,
      available,
    },
  });

  // If inventory is now available, trigger notifications
  if (available > 0) {
    console.log(
      `Inventory available for item ${inventory_item_id} at shop ${shopDomain}`
    );

    // Note: In production, you'd need to map inventory_item_id to variant_id
    // using Shopify Admin API, then fetch and notify waitlist entries

    // This is a placeholder - actual implementation requires:
    // 1. Query Shopify API to get variant_id from inventory_item_id
    // 2. Get waitlist entries for that variant
    // 3. Send notifications
  }
}

async function handleProductUpdate(
  shopDomain: string,
  payload: {
    id: number;
    title: string;
    variants: Array<{
      id: number;
      title: string;
      inventory_quantity: number;
    }>;
  }
) {
  const { id: productId, title: productTitle, variants } = payload;

  // Check each variant for inventory changes
  for (const variant of variants) {
    if (variant.inventory_quantity > 0) {
      const variantId = variant.id.toString();
      const entries = getWaitlistByVariant(shopDomain, variantId);

      if (entries.length > 0) {
        console.log(
          `Found ${entries.length} waitlist entries for variant ${variantId}`
        );

        // Log the restock event
        logAnalyticsEvent({
          shopDomain,
          eventType: "product_restocked",
          productId: productId.toString(),
          variantId,
          metadata: {
            inventory_quantity: variant.inventory_quantity,
            waitlist_count: entries.length,
          },
        });

        // Auto-send notifications (optional - can be disabled via settings)
        const autoNotify = process.env.AUTO_NOTIFY === "true";
        if (autoNotify) {
          const shopData = {
            shopName: shopDomain.replace(".myshopify.com", ""),
            shopUrl: `https://${shopDomain}`,
          };

          const result = await sendBulkNotifications(entries, shopData);
          console.log(
            `Sent ${result.sent} notifications, ${result.failed} failed`
          );
        }
      }
    }
  }
}
