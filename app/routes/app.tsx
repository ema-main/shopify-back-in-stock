import { Outlet, useLocation, Link } from "@remix-run/react";
import { AppProvider, Frame, Navigation } from "@shopify/polaris";
import {
  HomeIcon,
  ProductIcon,
  ChartLineIcon,
  SettingsIcon,
} from "@shopify/polaris-icons";
import enTranslations from "@shopify/polaris/locales/en.json";

export default function AppLayout() {
  const location = useLocation();

  const navigationMarkup = (
    <Navigation location={location.pathname}>
      <Navigation.Section
        items={[
          {
            url: "/app",
            label: "Dashboard",
            icon: HomeIcon,
            matchedUrl: location.pathname === "/app",
          },
          {
            url: "/app/products",
            label: "Products",
            icon: ProductIcon,
            matchedUrl: location.pathname === "/app/products",
          },
          {
            url: "/app/analytics",
            label: "Analytics",
            icon: ChartLineIcon,
            matchedUrl: location.pathname === "/app/analytics",
          },
          {
            url: "/app/settings",
            label: "Settings",
            icon: SettingsIcon,
            matchedUrl: location.pathname === "/app/settings",
          },
        ]}
      />
    </Navigation>
  );

  return (
    <AppProvider i18n={enTranslations}>
      <Frame navigation={navigationMarkup}>
        <Outlet />
      </Frame>
    </AppProvider>
  );
}
