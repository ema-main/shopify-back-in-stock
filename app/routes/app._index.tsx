import { json, type LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData, Link } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  Text,
  BlockStack,
  InlineStack,
  Box,
  Divider,
  Badge,
  Icon,
  Button,
  DataTable,
  EmptyState,
  Thumbnail,
} from "@shopify/polaris";
import {
  EmailIcon,
  NotificationIcon,
  ChartLineIcon,
  ProductIcon,
} from "@shopify/polaris-icons";
import { getWaitlistStats, getWaitlistByShop } from "~/lib/waitlist.server";

export async function loader({ request }: LoaderFunctionArgs) {
  // In production, get shop domain from session/auth
  const shopDomain = "example-shop.myshopify.com";

  const stats = getWaitlistStats(shopDomain);
  const recentEntries = getWaitlistByShop(shopDomain).slice(0, 10);

  return json({ stats, recentEntries, shopDomain });
}

export default function Dashboard() {
  const { stats, recentEntries } = useLoaderData<typeof loader>();

  return (
    <Page title="Back In Stock">
      <BlockStack gap="500">
        {/* Stats Cards */}
        <Layout>
          <Layout.Section variant="oneQuarter">
            <Card>
              <BlockStack gap="200">
                <InlineStack align="space-between">
                  <Text as="h3" variant="headingMd">
                    Total Signups
                  </Text>
                  <Icon source={EmailIcon} tone="base" />
                </InlineStack>
                <Text as="p" variant="heading2xl" fontWeight="bold">
                  {stats.totalSignups}
                </Text>
                <Text as="p" variant="bodySm" tone="subdued">
                  All time waitlist signups
                </Text>
              </BlockStack>
            </Card>
          </Layout.Section>

          <Layout.Section variant="oneQuarter">
            <Card>
              <BlockStack gap="200">
                <InlineStack align="space-between">
                  <Text as="h3" variant="headingMd">
                    Pending
                  </Text>
                  <Badge tone="attention">
                    {stats.pendingNotifications}
                  </Badge>
                </InlineStack>
                <Text as="p" variant="heading2xl" fontWeight="bold">
                  {stats.pendingNotifications}
                </Text>
                <Text as="p" variant="bodySm" tone="subdued">
                  Waiting for restock
                </Text>
              </BlockStack>
            </Card>
          </Layout.Section>

          <Layout.Section variant="oneQuarter">
            <Card>
              <BlockStack gap="200">
                <InlineStack align="space-between">
                  <Text as="h3" variant="headingMd">
                    Sent
                  </Text>
                  <Icon source={NotificationIcon} tone="success" />
                </InlineStack>
                <Text as="p" variant="heading2xl" fontWeight="bold">
                  {stats.sentNotifications}
                </Text>
                <Text as="p" variant="bodySm" tone="subdued">
                  Notifications sent
                </Text>
              </BlockStack>
            </Card>
          </Layout.Section>

          <Layout.Section variant="oneQuarter">
            <Card>
              <BlockStack gap="200">
                <InlineStack align="space-between">
                  <Text as="h3" variant="headingMd">
                    Conversions
                  </Text>
                  <Icon source={ChartLineIcon} tone="success" />
                </InlineStack>
                <Text as="p" variant="heading2xl" fontWeight="bold">
                  {stats.conversionRate}%
                </Text>
                <Text as="p" variant="bodySm" tone="subdued">
                  {stats.conversions} purchases from notifications
                </Text>
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>

        {/* Top Products */}
        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <InlineStack align="space-between">
                  <Text as="h2" variant="headingLg">
                    Top Waitlisted Products
                  </Text>
                  <Link to="/app/products">
                    <Button variant="plain">View all products</Button>
                  </Link>
                </InlineStack>

                {stats.topProducts && stats.topProducts.length > 0 ? (
                  <DataTable
                    columnContentTypes={["text", "text", "numeric", "numeric"]}
                    headings={["Product", "ID", "Total Signups", "Pending"]}
                    rows={stats.topProducts.map((product: any) => [
                      <InlineStack gap="300" blockAlign="center" key={product.product_id}>
                        {product.product_image ? (
                          <Thumbnail
                            source={product.product_image}
                            alt={product.product_title || "Product"}
                            size="small"
                          />
                        ) : (
                          <Icon source={ProductIcon} />
                        )}
                        <Text as="span" variant="bodyMd">
                          {product.product_title || "Unknown Product"}
                        </Text>
                      </InlineStack>,
                      product.product_id,
                      product.waitlist_count,
                      <Badge
                        key={`pending-${product.product_id}`}
                        tone={product.pending_count > 0 ? "attention" : "success"}
                      >
                        {product.pending_count}
                      </Badge>,
                    ])}
                  />
                ) : (
                  <EmptyState
                    heading="No waitlist entries yet"
                    image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
                  >
                    <p>
                      When customers sign up for back-in-stock notifications,
                      you'll see them here.
                    </p>
                  </EmptyState>
                )}
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>

        {/* Recent Activity */}
        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingLg">
                  Recent Signups
                </Text>

                {recentEntries.length > 0 ? (
                  <DataTable
                    columnContentTypes={["text", "text", "text", "text"]}
                    headings={["Email", "Product", "Variant", "Date"]}
                    rows={recentEntries.map((entry: any) => [
                      entry.customer_email,
                      entry.product_title || entry.product_id,
                      entry.variant_title || "-",
                      new Date(entry.created_at).toLocaleDateString(),
                    ])}
                  />
                ) : (
                  <Text as="p" tone="subdued">
                    No recent signups
                  </Text>
                )}
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>
      </BlockStack>
    </Page>
  );
}
