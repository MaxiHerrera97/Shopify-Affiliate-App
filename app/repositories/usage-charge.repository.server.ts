import prisma from "../db.server";

type CommonUsageChargeInput = {
  shop: string;
  conversionId: string;
  idempotencyKey: string;
  amount: number;
  currencyCode: string;
  subscriptionLineItemId: string | null | undefined;
};

export async function upsertChargedUsageCharge(
  input: CommonUsageChargeInput & { usageRecordId: string },
) {
  return prisma.usageCharge.upsert({
    where: { idempotencyKey: input.idempotencyKey },
    create: {
      shop: input.shop,
      conversionId: input.conversionId,
      subscriptionLineItemId: input.subscriptionLineItemId,
      usageRecordId: input.usageRecordId,
      idempotencyKey: input.idempotencyKey,
      amount: Number(input.amount.toFixed(2)),
      currencyCode: input.currencyCode,
      status: "CHARGED",
    },
    update: {
      subscriptionLineItemId: input.subscriptionLineItemId,
      usageRecordId: input.usageRecordId,
      amount: Number(input.amount.toFixed(2)),
      currencyCode: input.currencyCode,
      status: "CHARGED",
      errorMessage: null,
    },
  });
}

export async function upsertFailedUsageCharge(
  input: CommonUsageChargeInput & { errorMessage: string },
) {
  return prisma.usageCharge.upsert({
    where: { idempotencyKey: input.idempotencyKey },
    create: {
      shop: input.shop,
      conversionId: input.conversionId,
      subscriptionLineItemId: input.subscriptionLineItemId,
      idempotencyKey: input.idempotencyKey,
      amount: Number(input.amount.toFixed(2)),
      currencyCode: input.currencyCode,
      status: "FAILED",
      errorMessage: input.errorMessage,
    },
    update: {
      subscriptionLineItemId: input.subscriptionLineItemId,
      amount: Number(input.amount.toFixed(2)),
      currencyCode: input.currencyCode,
      status: "FAILED",
      errorMessage: input.errorMessage,
    },
  });
}

export async function upsertSkippedUsageCharge(
  input: CommonUsageChargeInput & { reason: string },
) {
  return prisma.usageCharge.upsert({
    where: { idempotencyKey: input.idempotencyKey },
    create: {
      shop: input.shop,
      conversionId: input.conversionId,
      subscriptionLineItemId: null,
      idempotencyKey: input.idempotencyKey,
      amount: Number(input.amount.toFixed(2)),
      currencyCode: input.currencyCode,
      status: "SKIPPED",
      errorMessage: input.reason,
    },
    update: {
      subscriptionLineItemId: null,
      amount: Number(input.amount.toFixed(2)),
      currencyCode: input.currencyCode,
      status: "SKIPPED",
      errorMessage: input.reason,
    },
  });
}

export async function deleteAllShopUsageCharges(shop: string) {
  return prisma.usageCharge.deleteMany({ where: { shop } });
}

