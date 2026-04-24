import type { HeadersFunction, LoaderFunctionArgs } from "react-router";
import { Outlet, useLoaderData, useRouteError } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { AppProvider } from "@shopify/shopify-app-react-router/react";

import { authenticate } from "../shopify.server";
import { USAGE_PLAN } from "../config/billing.server";
import { ensureShopSettings } from "../repositories/shop-settings.repository.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { billing, session } = await authenticate.admin(request);
  const shopSettings = await ensureShopSettings(session.shop);
  const requestUrl = new URL(request.url);
  const isLocalRequestHost =
    requestUrl.hostname === "localhost" ||
    requestUrl.hostname === "127.0.0.1" ||
    requestUrl.hostname === "::1";
  const isDevRuntime = process.env.NODE_ENV !== "production";
  const strictBilling = process.env.BILLING_STRICT_MODE === "true";
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
  const forwardedOrigin = forwardedHost
    ? `${forwardedProto}://${forwardedHost}`
    : null;
  const configuredAppUrl = process.env.SHOPIFY_APP_URL || "";
  const appOrigin =
    configuredAppUrl ||
    (isLocalRequestHost ? "https://localhost:3000" : forwardedOrigin || requestUrl.origin);
  const returnUrl = `${appOrigin.replace(/\/$/, "")}/app`;
  const isLocalAppUrl = appOrigin.includes("localhost");
  const shouldIgnoreBillingErrors =
    !strictBilling && isDevRuntime && (isLocalRequestHost || isLocalAppUrl);

  try {
    await billing.require({
      plans: [USAGE_PLAN],
      isTest: shopSettings.isTestMode,
      onFailure: async () =>
        billing.request({
          plan: USAGE_PLAN,
          isTest: shopSettings.isTestMode,
          returnUrl,
        }),
    });
  } catch (error) {
    if (!shouldIgnoreBillingErrors) {
      throw error;
    }

    console.error("Billing bootstrap skipped in development mode:", error);
  }

  return {
    apiKey: process.env.SHOPIFY_API_KEY || "",
  };
};

export default function App() {
  const { apiKey } = useLoaderData<typeof loader>();

  return (
    <AppProvider embedded apiKey={apiKey}>
      <s-app-nav>
        <s-link href="/app">Dashboard</s-link>
        <s-link href="/app/affiliates">Affiliates</s-link>
      </s-app-nav>
      <Outlet />
    </AppProvider>
  );
}

export function ErrorBoundary() {
  return boundary.error(useRouteError());
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
