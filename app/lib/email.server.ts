import nodemailer from "nodemailer";
import { logNotification, markAsNotified } from "./waitlist.server";
import type { WaitlistEntry } from "./db.server";

interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
  from: string;
}

// Default config - in production, this should come from shop settings or env vars
const defaultConfig: EmailConfig = {
  host: process.env.SMTP_HOST || "smtp.example.com",
  port: parseInt(process.env.SMTP_PORT || "587"),
  secure: process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
  },
  from: process.env.SMTP_FROM || "noreply@example.com",
};

function createTransporter(config: EmailConfig = defaultConfig) {
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: config.auth,
  });
}

export interface NotificationEmailData {
  shopDomain: string;
  shopName: string;
  productTitle: string;
  variantTitle?: string;
  productImage?: string;
  productUrl: string;
}

function generateEmailHtml(data: NotificationEmailData): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Good news! Your item is back in stock</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f4f4f4;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f4; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
          <!-- Header -->
          <tr>
            <td style="background-color: #000000; padding: 30px; text-align: center;">
              <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 600;">
                ${data.shopName}
              </h1>
            </td>
          </tr>
          
          <!-- Main Content -->
          <tr>
            <td style="padding: 40px 30px;">
              <h2 style="margin: 0 0 20px 0; color: #333333; font-size: 22px; text-align: center;">
                Great news! 🎉
              </h2>
              <p style="margin: 0 0 30px 0; color: #666666; font-size: 16px; line-height: 1.6; text-align: center;">
                The item you've been waiting for is back in stock!
              </p>
              
              <!-- Product Card -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f9f9f9; border-radius: 8px; padding: 20px;">
                <tr>
                  ${
                    data.productImage
                      ? `
                  <td width="120" style="vertical-align: top; padding: 20px;">
                    <img src="${data.productImage}" alt="${data.productTitle}" style="width: 100px; height: 100px; object-fit: cover; border-radius: 8px;">
                  </td>
                  `
                      : ""
                  }
                  <td style="vertical-align: middle; padding: 20px;">
                    <h3 style="margin: 0 0 8px 0; color: #333333; font-size: 18px;">
                      ${data.productTitle}
                    </h3>
                    ${
                      data.variantTitle
                        ? `
                    <p style="margin: 0; color: #666666; font-size: 14px;">
                      ${data.variantTitle}
                    </p>
                    `
                        : ""
                    }
                  </td>
                </tr>
              </table>
              
              <!-- CTA Button -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-top: 30px;">
                <tr>
                  <td align="center">
                    <a href="${data.productUrl}" style="display: inline-block; background-color: #000000; color: #ffffff; text-decoration: none; padding: 16px 40px; border-radius: 6px; font-size: 16px; font-weight: 600;">
                      Shop Now
                    </a>
                  </td>
                </tr>
              </table>
              
              <p style="margin: 30px 0 0 0; color: #999999; font-size: 14px; text-align: center;">
                Hurry! Stock is limited and items may sell out quickly.
              </p>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f9f9f9; padding: 30px; text-align: center; border-top: 1px solid #eeeeee;">
              <p style="margin: 0 0 10px 0; color: #999999; font-size: 12px;">
                You received this email because you signed up for back-in-stock notifications.
              </p>
              <p style="margin: 0; color: #999999; font-size: 12px;">
                © ${new Date().getFullYear()} ${data.shopName}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

function generateEmailText(data: NotificationEmailData): string {
  return `
Great news from ${data.shopName}!

The item you've been waiting for is back in stock:

${data.productTitle}${data.variantTitle ? ` - ${data.variantTitle}` : ""}

Shop now: ${data.productUrl}

Hurry! Stock is limited and items may sell out quickly.

---
You received this email because you signed up for back-in-stock notifications.
  `.trim();
}

export async function sendNotificationEmail(
  entry: WaitlistEntry,
  shopData: { shopName: string; shopUrl: string }
): Promise<{ success: boolean; error?: string }> {
  const emailData: NotificationEmailData = {
    shopDomain: entry.shop_domain,
    shopName: shopData.shopName,
    productTitle: entry.product_title || "Product",
    variantTitle: entry.variant_title || undefined,
    productImage: entry.product_image || undefined,
    productUrl: `${shopData.shopUrl}/products/${entry.product_id}?variant=${entry.variant_id}`,
  };

  try {
    const transporter = createTransporter();

    await transporter.sendMail({
      from: defaultConfig.from,
      to: entry.customer_email,
      subject: `Good news! ${emailData.productTitle} is back in stock`,
      text: generateEmailText(emailData),
      html: generateEmailHtml(emailData),
    });

    // Log successful notification
    logNotification({
      shopDomain: entry.shop_domain,
      waitlistEntryId: entry.id,
      variantId: entry.variant_id,
      customerEmail: entry.customer_email,
      status: "sent",
    });

    // Mark entry as notified
    markAsNotified([entry.id]);

    return { success: true };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";

    // Log failed notification
    logNotification({
      shopDomain: entry.shop_domain,
      waitlistEntryId: entry.id,
      variantId: entry.variant_id,
      customerEmail: entry.customer_email,
      status: "failed",
      errorMessage,
    });

    return { success: false, error: errorMessage };
  }
}

export async function sendBulkNotifications(
  entries: WaitlistEntry[],
  shopData: { shopName: string; shopUrl: string }
): Promise<{ sent: number; failed: number; errors: string[] }> {
  const results = {
    sent: 0,
    failed: 0,
    errors: [] as string[],
  };

  for (const entry of entries) {
    const result = await sendNotificationEmail(entry, shopData);
    if (result.success) {
      results.sent++;
    } else {
      results.failed++;
      if (result.error) {
        results.errors.push(`${entry.customer_email}: ${result.error}`);
      }
    }

    // Small delay between emails to avoid rate limiting
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  return results;
}
