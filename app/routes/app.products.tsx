import { json, type LoaderFunctionArgs, type ActionFunctionArgs } from "@remix-run/node";
import { useLoaderData, useFetcher } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  Text,
  BlockStack,
  InlineStack,
  Badge,
  Button,
  DataTable,
  EmptyState,
  Thumbnail,
  Modal,
  Banner,
} from "@shopify/polaris";
import { useState, useCallback } from "react";
import { getWaitlistStats, getProductWaitlist, getWaitlistByVariant } from "~/lib/waitlist.server";
import { sendBulkNotifications } from "~/lib/email.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const shopDomain = "example-shop.myshopify.com";
  const stats = getWaitlistStats(shopDomain);
  
  return json({ 
    shopDomain,
    topProducts: stats.topProducts || [],
  });
}

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const action = formData.get("_action") as string;
  const shopDomain = formData.get("shopDomain") as string;
  const variantId = formData.get("variantId") as string;

  if (action === "send_notifications") {
    const entries = getWaitlistByVariant(shopDomain, variantId);
    
    if (entries.length === 0) {
      return json({ success: false, message: "No pending notifications" });
    }

    // In production, get actual shop data from Shopify API
    const shopData = {
      shopName: "Example Shop",
      shopUrl: `https://${shopDomain}`,
    };

    const result = await sendBulkNotifications(entries, shopData);

    return json({
      success: true,
      message: `Sent ${result.sent} notifications${result.failed > 0 ? `, ${result.failed} failed` : ""}`,
      ...result,
    });
  }

  return json({ success: false, message: "Unknown action" });
}

export default function ProductsPage() {
  const { shopDomain, topProducts } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const handleViewProduct = useCallback((product: any) => {
    setSelectedProduct(product);
    setModalOpen(true);
  }, []);

  const handleSendNotifications = useCallback((variantId: string) => {
    fetcher.submit(
      {
        _action: "send_notifications",
        shopDomain,
        variantId,
      },
      { method: "post" }
    );
  }, [fetcher, shopDomain]);

  const isLoading = fetcher.state !== "idle";

  return (
    <Page
      title="Products"
      backAction={{ content: "Dashboard", url: "/app" }}
    >
      <Layout>
        <Layout.Section>
          {fetcher.data?.message && (
            <Banner
              title={fetcher.data.success ? "Success" : "Error"}
              tone={fetcher.data.success ? "success" : "critical"}
              onDismiss={() => {}}
            >
              <p>{fetcher.data.message}</p>
            </Banner>
          )}

          <Card>
            <BlockStack gap="400">
              <Text as="h2" variant="headingLg">
                Products with Waitlists
              </Text>

              {topProducts.length > 0 ? (
                <DataTable
                  columnContentTypes={["text", "numeric", "numeric", "text"]}
                  headings={["Product", "Total Signups", "Pending", "Actions"]}
                  rows={topProducts.map((product: any) => [
                    <InlineStack gap="300" blockAlign="center" key={product.product_id}>
                      {product.product_image && (
                        <Thumbnail
                          source={product.product_image}
                          alt={product.product_title || "Product"}
                          size="small"
                        />
                      )}
                      <BlockStack gap="100">
                        <Text as="span" variant="bodyMd" fontWeight="semibold">
                          {product.product_title || "Unknown Product"}
                        </Text>
                        <Text as="span" variant="bodySm" tone="subdued">
                          ID: {product.product_id}
                        </Text>
                      </BlockStack>
                    </InlineStack>,
                    product.waitlist_count,
                    <Badge
                      key={`badge-${product.product_id}`}
                      tone={product.pending_count > 0 ? "attention" : "success"}
                    >
                      {product.pending_count}
                    </Badge>,
                    <InlineStack gap="200" key={`actions-${product.product_id}`}>
                      <Button
                        size="slim"
                        onClick={() => handleViewProduct(product)}
                      >
                        View Details
                      </Button>
                      {product.pending_count > 0 && (
                        <Button
                          size="slim"
                          variant="primary"
                          loading={isLoading}
                          onClick={() => handleSendNotifications(product.product_id)}
                        >
                          Send Notifications
                        </Button>
                      )}
                    </InlineStack>,
                  ])}
                />
              ) : (
                <EmptyState
                  heading="No products with waitlists"
                  image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
                >
                  <p>
                    Products will appear here when customers sign up for
                    back-in-stock notifications.
                  </p>
                </EmptyState>
              )}
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>

      {/* Product Detail Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={selectedProduct?.product_title || "Product Details"}
        primaryAction={{
          content: "Send All Notifications",
          onAction: () => {
            if (selectedProduct) {
              handleSendNotifications(selectedProduct.product_id);
              setModalOpen(false);
            }
          },
          loading: isLoading,
          disabled: !selectedProduct?.pending_count,
        }}
        secondaryActions={[
          {
            content: "Close",
            onAction: () => setModalOpen(false),
          },
        ]}
      >
        <Modal.Section>
          {selectedProduct && (
            <BlockStack gap="400">
              <InlineStack gap="400">
                {selectedProduct.product_image && (
                  <Thumbnail
                    source={selectedProduct.product_image}
                    alt={selectedProduct.product_title}
                    size="large"
                  />
                )}
                <BlockStack gap="200">
                  <Text as="h3" variant="headingMd">
                    {selectedProduct.product_title}
                  </Text>
                  <Text as="p" tone="subdued">
                    Product ID: {selectedProduct.product_id}
                  </Text>
                </BlockStack>
              </InlineStack>

              <BlockStack gap="200">
                <InlineStack gap="400">
                  <BlockStack gap="100">
                    <Text as="p" variant="bodySm" tone="subdued">
                      Total Signups
                    </Text>
                    <Text as="p" variant="headingLg">
                      {selectedProduct.waitlist_count}
                    </Text>
                  </BlockStack>
                  <BlockStack gap="100">
                    <Text as="p" variant="bodySm" tone="subdued">
                      Pending Notifications
                    </Text>
                    <Text as="p" variant="headingLg">
                      <Badge tone={selectedProduct.pending_count > 0 ? "attention" : "success"}>
                        {selectedProduct.pending_count}
                      </Badge>
                    </Text>
                  </BlockStack>
                </InlineStack>
              </BlockStack>
            </BlockStack>
          )}
        </Modal.Section>
      </Modal>
    </Page>
  );
}
