import { json, type LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  Text,
  BlockStack,
  InlineStack,
  Select,
  Box,
} from "@shopify/polaris";
import { useState } from "react";
import { getAnalytics, getWaitlistStats } from "~/lib/waitlist.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const days = parseInt(url.searchParams.get("days") || "30");
  const shopDomain = "example-shop.myshopify.com";

  const analytics = getAnalytics(shopDomain, days);
  const stats = getWaitlistStats(shopDomain);

  return json({ analytics, stats, days });
}

export default function AnalyticsPage() {
  const { analytics, stats, days } = useLoaderData<typeof loader>();
  const [selectedDays, setSelectedDays] = useState(days.toString());

  const timeOptions = [
    { label: "Last 7 days", value: "7" },
    { label: "Last 30 days", value: "30" },
    { label: "Last 90 days", value: "90" },
  ];

  return (
    <Page
      title="Analytics"
      backAction={{ content: "Dashboard", url: "/app" }}
    >
      <BlockStack gap="500">
        {/* Time Period Selector */}
        <Layout>
          <Layout.Section>
            <Card>
              <InlineStack align="space-between" blockAlign="center">
                <Text as="h2" variant="headingMd">
                  Analytics Overview
                </Text>
                <Box width="200px">
                  <Select
                    label=""
                    options={timeOptions}
                    value={selectedDays}
                    onChange={(value) => {
                      setSelectedDays(value);
                      window.location.href = `/app/analytics?days=${value}`;
                    }}
                  />
                </Box>
              </InlineStack>
            </Card>
          </Layout.Section>
        </Layout>

        {/* Summary Stats */}
        <Layout>
          <Layout.Section variant="oneThird">
            <Card>
              <BlockStack gap="200">
                <Text as="h3" variant="headingMd">
                  Total Signups
                </Text>
                <Text as="p" variant="heading2xl" fontWeight="bold">
                  {stats.totalSignups}
                </Text>
                <Text as="p" variant="bodySm" tone="subdued">
                  All time
                </Text>
              </BlockStack>
            </Card>
          </Layout.Section>

          <Layout.Section variant="oneThird">
            <Card>
              <BlockStack gap="200">
                <Text as="h3" variant="headingMd">
                  Notifications Sent
                </Text>
                <Text as="p" variant="heading2xl" fontWeight="bold">
                  {stats.sentNotifications}
                </Text>
                <Text as="p" variant="bodySm" tone="subdued">
                  All time
                </Text>
              </BlockStack>
            </Card>
          </Layout.Section>

          <Layout.Section variant="oneThird">
            <Card>
              <BlockStack gap="200">
                <Text as="h3" variant="headingMd">
                  Conversion Rate
                </Text>
                <Text as="p" variant="heading2xl" fontWeight="bold">
                  {stats.conversionRate}%
                </Text>
                <Text as="p" variant="bodySm" tone="subdued">
                  {stats.conversions} conversions
                </Text>
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>

        {/* Charts Placeholder - In production, use a charting library */}
        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingLg">
                  Signups Over Time
                </Text>
                {analytics.signupsByDay.length > 0 ? (
                  <Box padding="400" background="bg-surface-secondary" borderRadius="200">
                    <BlockStack gap="200">
                      {analytics.signupsByDay.map((day: any) => (
                        <InlineStack key={day.date} align="space-between">
                          <Text as="span" variant="bodySm">
                            {day.date}
                          </Text>
                          <InlineStack gap="200" blockAlign="center">
                            <Box
                              background="bg-fill-success"
                              borderRadius="100"
                              minHeight="8px"
                              minWidth={`${Math.max(day.count * 10, 10)}px`}
                            />
                            <Text as="span" variant="bodySm" fontWeight="semibold">
                              {day.count}
                            </Text>
                          </InlineStack>
                        </InlineStack>
                      ))}
                    </BlockStack>
                  </Box>
                ) : (
                  <Text as="p" tone="subdued">
                    No signup data for this period
                  </Text>
                )}
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>

        <Layout>
          <Layout.Section variant="oneHalf">
            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingLg">
                  Notifications Sent
                </Text>
                {analytics.notificationsByDay.length > 0 ? (
                  <Box padding="400" background="bg-surface-secondary" borderRadius="200">
                    <BlockStack gap="200">
                      {analytics.notificationsByDay.map((day: any) => (
                        <InlineStack key={day.date} align="space-between">
                          <Text as="span" variant="bodySm">
                            {day.date}
                          </Text>
                          <Text as="span" variant="bodySm" fontWeight="semibold">
                            {day.count}
                          </Text>
                        </InlineStack>
                      ))}
                    </BlockStack>
                  </Box>
                ) : (
                  <Text as="p" tone="subdued">
                    No notifications sent in this period
                  </Text>
                )}
              </BlockStack>
            </Card>
          </Layout.Section>

          <Layout.Section variant="oneHalf">
            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingLg">
                  Conversions
                </Text>
                {analytics.conversionsByDay.length > 0 ? (
                  <Box padding="400" background="bg-surface-secondary" borderRadius="200">
                    <BlockStack gap="200">
                      {analytics.conversionsByDay.map((day: any) => (
                        <InlineStack key={day.date} align="space-between">
                          <Text as="span" variant="bodySm">
                            {day.date}
                          </Text>
                          <Text as="span" variant="bodySm" fontWeight="semibold">
                            {day.count}
                          </Text>
                        </InlineStack>
                      ))}
                    </BlockStack>
                  </Box>
                ) : (
                  <Text as="p" tone="subdued">
                    No conversions in this period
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
