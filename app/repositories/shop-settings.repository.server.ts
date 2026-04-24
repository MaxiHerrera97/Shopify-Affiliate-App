import prisma from "../db.server";
import {
  BILLING_CURRENCY,
  BILLING_TEST_MODE,
  DEFAULT_CAPPED_AMOUNT,
  USAGE_PLAN,
} from "../config/billing.server";

export async function ensureShopSettings(shop: string) {
  return prisma.shopSettings.upsert({
    where: { shop },
    create: {
      shop,
      cappedAmount: DEFAULT_CAPPED_AMOUNT,
      currencyCode: BILLING_CURRENCY,
      isTestMode: BILLING_TEST_MODE,
      billingPlanName: USAGE_PLAN,
    },
    update: {},
  });
}

export async function getShopCurrencyCode(shop: string) {
  const settings = await prisma.shopSettings.findUnique({
    where: { shop },
    select: { currencyCode: true },
  });

  return settings?.currencyCode || BILLING_CURRENCY;
}

export async function deleteShopSettings(shop: string) {
  return prisma.shopSettings.deleteMany({ where: { shop } });
}
