import "@shopify/shopify-app-react-router/adapters/node";
import {
  ApiVersion,
  AppDistribution,
  BillingInterval,
  shopifyApp,
} from "@shopify/shopify-app-react-router/server";
import { PrismaSessionStorage } from "@shopify/shopify-app-session-storage-prisma";
import prisma from "./db.server";
import {
  BILLING_CURRENCY,
  DEFAULT_CAPPED_AMOUNT,
  USAGE_PLAN,
} from "./config/billing.server";
import { ensureShopSettings } from "./repositories/shop-settings.repository.server";
const prismaSessionStorage = new PrismaSessionStorage(prisma);

const shopify = shopifyApp({
  apiKey: process.env.SHOPIFY_API_KEY,
  apiSecretKey: process.env.SHOPIFY_API_SECRET || "",
  apiVersion: ApiVersion.October25,
  scopes: process.env.SCOPES?.split(","),
  appUrl: process.env.SHOPIFY_APP_URL || "",
  authPathPrefix: "/auth",
  sessionStorage:
    prismaSessionStorage as unknown as NonNullable<
      Parameters<typeof shopifyApp>[0]["sessionStorage"]
    >,
  billing: {
    [USAGE_PLAN]: {
      lineItems: [
        {
          interval: BillingInterval.Usage,
          amount: DEFAULT_CAPPED_AMOUNT,
          currencyCode: BILLING_CURRENCY,
          terms: "5% service fee for every referred sale processed by Affiliate Engine.",
        },
      ],
    },
  },
  distribution: AppDistribution.AppStore,
  future: {
    expiringOfflineAccessTokens: true,
  },
  hooks: {
    afterAuth: async ({ session }) => {
      await ensureShopSettings(session.shop);
    },
  },
  ...(process.env.SHOP_CUSTOM_DOMAIN
    ? { customShopDomains: [process.env.SHOP_CUSTOM_DOMAIN] }
    : {}),
});

export default shopify;
export const apiVersion = ApiVersion.October25;
export const addDocumentResponseHeaders = shopify.addDocumentResponseHeaders;
export const authenticate = shopify.authenticate;
export const unauthenticated = shopify.unauthenticated;
export const login = shopify.login;
export const registerWebhooks = shopify.registerWebhooks;
export const sessionStorage = shopify.sessionStorage;
