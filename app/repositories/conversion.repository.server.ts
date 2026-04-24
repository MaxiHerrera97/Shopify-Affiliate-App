import prisma from "../db.server";
import type { PixelConversionPayload } from "../contracts/pixel-conversion.contract.server";

export async function findDuplicateConversion(
  shop: string,
  sourceEventId: string,
  orderId: string,
) {
  return prisma.conversion.findFirst({
    where: {
      shop,
      OR: [{ sourceEventId }, { orderId }],
    },
    select: { id: true },
  });
}

export async function createConversion(args: {
  payload: PixelConversionPayload;
  affiliateId: string;
  affiliateCode: string;
  appFeeAmount: number;
  affiliateCommissionAmount: number;
}) {
  const { payload, affiliateId, affiliateCode, appFeeAmount, affiliateCommissionAmount } = args;

  return prisma.conversion.create({
    data: {
      shop: payload.shop,
      affiliateId,
      affiliateCode,
      sourceEventId: payload.sourceEventId,
      orderId: payload.orderId,
      orderName: payload.orderName,
      checkoutToken: payload.checkoutToken,
      orderTotal: payload.orderTotal,
      currencyCode: payload.currencyCode,
      appFeeAmount,
      affiliateCommissionAmount,
      rawPayload: JSON.stringify(payload),
    },
  });
}

export async function markConversionCharged(conversionId: string) {
  return prisma.conversion.update({
    where: { id: conversionId },
    data: {
      billingStatus: "CHARGED",
      billingError: null,
    },
  });
}

export async function markConversionFailed(conversionId: string, errorMessage: string) {
  return prisma.conversion.update({
    where: { id: conversionId },
    data: {
      billingStatus: "FAILED",
      billingError: errorMessage,
    },
  });
}

export async function markConversionSkipped(conversionId: string, reason: string) {
  return prisma.conversion.update({
    where: { id: conversionId },
    data: {
      billingStatus: "SKIPPED",
      billingError: reason,
    },
  });
}

export async function getDashboardMetrics(shop: string) {
  const [aggregate, totalReferredSales] = await Promise.all([
    prisma.conversion.aggregate({
      where: { shop },
      _sum: {
        appFeeAmount: true,
        affiliateCommissionAmount: true,
      },
      _count: { _all: true },
    }),
    prisma.conversion.aggregate({
      where: { shop },
      _sum: { orderTotal: true },
    }),
  ]);

  return {
    referredSalesCount: aggregate._count._all,
    referredSalesAmount: Number((totalReferredSales._sum.orderTotal ?? 0).toFixed(2)),
    appCommissionAmount: Number((aggregate._sum.appFeeAmount ?? 0).toFixed(2)),
    affiliateCommissionAmount: Number(
      (aggregate._sum.affiliateCommissionAmount ?? 0).toFixed(2),
    ),
  };
}

export async function getRecentConversions(shop: string, take = 10) {
  return prisma.conversion.findMany({
    where: { shop },
    orderBy: { createdAt: "desc" },
    take,
    select: {
      id: true,
      orderId: true,
      orderName: true,
      affiliateCode: true,
      orderTotal: true,
      appFeeAmount: true,
      affiliateCommissionAmount: true,
      billingStatus: true,
      currencyCode: true,
      createdAt: true,
    },
  });
}

export async function deleteAllShopConversions(shop: string) {
  return prisma.conversion.deleteMany({ where: { shop } });
}

