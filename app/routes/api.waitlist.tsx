import { json, type ActionFunctionArgs, type LoaderFunctionArgs } from "@remix-run/node";
import { addToWaitlist, getWaitlistByVariant } from "~/lib/waitlist.server";

// CORS headers for cross-origin requests from storefront
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

// Handle preflight requests
export async function loader({ request }: LoaderFunctionArgs) {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const url = new URL(request.url);
  const shopDomain = url.searchParams.get("shop");
  const variantId = url.searchParams.get("variant_id");

  if (!shopDomain || !variantId) {
    return json(
      { error: "Missing shop or variant_id parameter" },
      { status: 400, headers: corsHeaders }
    );
  }

  const entries = getWaitlistByVariant(shopDomain, variantId);
  
  return json(
    { count: entries.length },
    { headers: corsHeaders }
  );
}

export async function action({ request }: ActionFunctionArgs) {
  // Handle preflight
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return json(
      { error: "Method not allowed" },
      { status: 405, headers: corsHeaders }
    );
  }

  try {
    const body = await request.json();
    
    const {
      shop_domain,
      product_id,
      variant_id,
      product_title,
      variant_title,
      product_image,
      email,
    } = body;

    // Validate required fields
    if (!shop_domain || !product_id || !variant_id || !email) {
      return json(
        { error: "Missing required fields: shop_domain, product_id, variant_id, email" },
        { status: 400, headers: corsHeaders }
      );
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return json(
        { error: "Invalid email address" },
        { status: 400, headers: corsHeaders }
      );
    }

    const entry = addToWaitlist({
      shopDomain: shop_domain,
      productId: product_id,
      variantId: variant_id,
      productTitle: product_title,
      variantTitle: variant_title,
      productImage: product_image,
      customerEmail: email,
    });

    if (!entry) {
      return json(
        { error: "Failed to add to waitlist" },
        { status: 500, headers: corsHeaders }
      );
    }

    return json(
      {
        success: true,
        message: "Successfully added to waitlist",
        entry: {
          id: entry.id,
          email: entry.customer_email,
          product_title: entry.product_title,
          variant_title: entry.variant_title,
        },
      },
      { status: 201, headers: corsHeaders }
    );
  } catch (error) {
    console.error("Waitlist API error:", error);
    return json(
      { error: "Internal server error" },
      { status: 500, headers: corsHeaders }
    );
  }
}
