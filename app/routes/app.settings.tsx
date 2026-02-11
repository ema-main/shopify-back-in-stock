import { json, type LoaderFunctionArgs, type ActionFunctionArgs } from "@remix-run/node";
import { useLoaderData, useFetcher } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  Text,
  BlockStack,
  TextField,
  Button,
  Banner,
  Checkbox,
  Divider,
  InlineStack,
} from "@shopify/polaris";
import { useState, useCallback } from "react";
import db from "~/lib/db.server";

interface ShopSettings {
  smtpHost: string;
  smtpPort: string;
  smtpUser: string;
  smtpPass: string;
  smtpFrom: string;
  autoNotify: boolean;
}

export async function loader({ request }: LoaderFunctionArgs) {
  const shopDomain = "example-shop.myshopify.com";
  
  const shop = db.prepare(`
    SELECT email_settings FROM shops WHERE shop_domain = ?
  `).get(shopDomain) as { email_settings: string | null } | undefined;

  const settings: ShopSettings = shop?.email_settings 
    ? JSON.parse(shop.email_settings)
    : {
        smtpHost: "",
        smtpPort: "587",
        smtpUser: "",
        smtpPass: "",
        smtpFrom: "",
        autoNotify: false,
      };

  return json({ settings, shopDomain });
}

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const shopDomain = formData.get("shopDomain") as string;
  
  const settings: ShopSettings = {
    smtpHost: formData.get("smtpHost") as string,
    smtpPort: formData.get("smtpPort") as string,
    smtpUser: formData.get("smtpUser") as string,
    smtpPass: formData.get("smtpPass") as string,
    smtpFrom: formData.get("smtpFrom") as string,
    autoNotify: formData.get("autoNotify") === "true",
  };

  // Upsert shop settings
  db.prepare(`
    INSERT INTO shops (shop_domain, email_settings, updated_at)
    VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(shop_domain) DO UPDATE SET
      email_settings = excluded.email_settings,
      updated_at = CURRENT_TIMESTAMP
  `).run(shopDomain, JSON.stringify(settings));

  return json({ success: true, message: "Settings saved successfully" });
}

export default function SettingsPage() {
  const { settings: initialSettings, shopDomain } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  
  const [settings, setSettings] = useState<ShopSettings>(initialSettings);

  const handleChange = useCallback((field: keyof ShopSettings) => (value: string | boolean) => {
    setSettings(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleSubmit = useCallback(() => {
    fetcher.submit(
      {
        shopDomain,
        ...settings,
        autoNotify: settings.autoNotify.toString(),
      },
      { method: "post" }
    );
  }, [fetcher, shopDomain, settings]);

  const isLoading = fetcher.state !== "idle";

  return (
    <Page
      title="Settings"
      backAction={{ content: "Dashboard", url: "/app" }}
    >
      <BlockStack gap="500">
        {fetcher.data?.message && (
          <Banner
            title={fetcher.data.success ? "Success" : "Error"}
            tone={fetcher.data.success ? "success" : "critical"}
            onDismiss={() => {}}
          >
            <p>{fetcher.data.message}</p>
          </Banner>
        )}

        <Layout>
          <Layout.AnnotatedSection
            title="Email Configuration"
            description="Configure your SMTP settings to send back-in-stock notifications."
          >
            <Card>
              <BlockStack gap="400">
                <TextField
                  label="SMTP Host"
                  value={settings.smtpHost}
                  onChange={handleChange("smtpHost")}
                  placeholder="smtp.example.com"
                  autoComplete="off"
                />
                <TextField
                  label="SMTP Port"
                  value={settings.smtpPort}
                  onChange={handleChange("smtpPort")}
                  placeholder="587"
                  type="number"
                  autoComplete="off"
                />
                <TextField
                  label="SMTP Username"
                  value={settings.smtpUser}
                  onChange={handleChange("smtpUser")}
                  placeholder="your-username"
                  autoComplete="off"
                />
                <TextField
                  label="SMTP Password"
                  value={settings.smtpPass}
                  onChange={handleChange("smtpPass")}
                  type="password"
                  placeholder="••••••••"
                  autoComplete="off"
                />
                <TextField
                  label="From Email"
                  value={settings.smtpFrom}
                  onChange={handleChange("smtpFrom")}
                  placeholder="noreply@yourstore.com"
                  type="email"
                  autoComplete="off"
                />
              </BlockStack>
            </Card>
          </Layout.AnnotatedSection>

          <Layout.AnnotatedSection
            title="Notification Settings"
            description="Configure how and when notifications are sent."
          >
            <Card>
              <BlockStack gap="400">
                <Checkbox
                  label="Auto-send notifications"
                  helpText="Automatically email customers when products are restocked via webhooks."
                  checked={settings.autoNotify}
                  onChange={handleChange("autoNotify")}
                />
              </BlockStack>
            </Card>
          </Layout.AnnotatedSection>
        </Layout>

        <InlineStack align="end">
          <Button
            variant="primary"
            onClick={handleSubmit}
            loading={isLoading}
          >
            Save Settings
          </Button>
        </InlineStack>
      </BlockStack>
    </Page>
  );
}
