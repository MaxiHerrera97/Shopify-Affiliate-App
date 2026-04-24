import type { PixelConversionPayload } from "../contracts/pixel-conversion.contract.server";
import { SERVICE_FEE_RATE } from "../config/billing.server";
import { createUsageChargeForConversion } from "./billing.server";
import { ensureShopSettings } from "../repositories/shop-settings.repository.server";
import { findActiveAffiliateByCode } from "../repositories/affiliate.repository.server";
import {
  createConversion,
  findDuplicateConversion,
  markConversionCharged,
  markConversionFailed,
  markConversionSkipped,
} from "../repositories/conversion.repository.server";
import {
  upsertFailedUsageCharge,
  upsertSkippedUsageCharge,
} from "../repositories/usage-charge.repository.server";

type ProcessConversionResult =
  | { status: "charged"; conversionId: string; usageRecordId: string }
  | { status: "duplicate"; conversionId: string }
  | { status: "ignored"; reason: string }
  | { status: "failed"; reason: string };

export async function processConversionEvent(
  payload: PixelConversionPayload,
): Promise<ProcessConversionResult> {
  await ensureShopSettings(payload.shop);

  const affiliate = await findActiveAffiliateByCode(payload.shop, payload.refCode);
  if (!affiliate) {
    return {
      status: "ignored",
      reason: `No active affiliate for code ${payload.refCode}.`,
    };
  }

  const duplicate = await findDuplicateConversion(
    payload.shop,
    payload.sourceEventId,
    payload.orderId,
  );
  if (duplicate) {
    return { status: "duplicate", conversionId: duplicate.id };
  }

  const appFeeAmount = Number((payload.orderTotal * SERVICE_FEE_RATE).toFixed(2));
  const affiliateCommissionAmount = Number(
    (payload.orderTotal * affiliate.commissionRate).toFixed(2),
  );

  const conversion = await createConversion({
    payload,
    affiliateId: affiliate.id,
    affiliateCode: affiliate.code,
    appFeeAmount,
    affiliateCommissionAmount,
  });

  const idempotencyKey = `${payload.shop}:${payload.orderId}:usage`;
  const usageDescription = `Affiliate fee for order ${payload.orderName || payload.orderId}`;
  const billingResult = await createUsageChargeForConversion({
    shop: payload.shop,
    conversionId: conversion.id,
    amount: appFeeAmount,
    currencyCode: payload.currencyCode,
    idempotencyKey,
    description: usageDescription,
  });

  if (billingResult.status === "charged") {
    await markConversionCharged(conversion.id);
    return {
      status: "charged",
      conversionId: conversion.id,
      usageRecordId: billingResult.usageRecordId,
    };
  }

  if (billingResult.status === "failed") {
    await Promise.all([
      markConversionFailed(conversion.id, billingResult.errorMessage),
      upsertFailedUsageCharge({
        shop: payload.shop,
        conversionId: conversion.id,
        idempotencyKey,
        amount: appFeeAmount,
        currencyCode: payload.currencyCode,
        subscriptionLineItemId: billingResult.subscriptionLineItemId,
        errorMessage: billingResult.errorMessage,
      }),
    ]);
    return {
      status: "failed",
      reason: billingResult.errorMessage,
    };
  }

  await Promise.all([
    markConversionSkipped(conversion.id, billingResult.errorMessage),
    upsertSkippedUsageCharge({
      shop: payload.shop,
      conversionId: conversion.id,
      idempotencyKey,
      amount: appFeeAmount,
      currencyCode: payload.currencyCode,
      subscriptionLineItemId: null,
      reason: billingResult.errorMessage,
    }),
  ]);

  return {
    status: "ignored",
    reason: billingResult.errorMessage,
  };
}

