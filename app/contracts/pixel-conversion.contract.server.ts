import {
  normalizeAffiliateCode,
  normalizeShopDomain,
  parseCurrency,
} from "../lib/domain.server";

export type PixelConversionPayload = {
  sourceEventId: string;
  shop: string;
  refCode: string;
  orderId: string;
  orderName?: string;
  checkoutToken?: string;
  orderTotal: number;
  currencyCode: string;
  occurredAt?: string;
};

export function validatePixelConversionPayload(
  payload: unknown,
): { ok: true; value: PixelConversionPayload } | { ok: false; error: string } {
  if (!payload || typeof payload !== "object") {
    return { ok: false, error: "Payload must be a JSON object." };
  }

  const parsedPayload = payload as Record<string, unknown>;
  const sourceEventId =
    typeof parsedPayload.sourceEventId === "string"
      ? parsedPayload.sourceEventId.trim()
      : "";
  const shop =
    typeof parsedPayload.shop === "string" ? parsedPayload.shop.trim() : "";
  const refCode =
    typeof parsedPayload.refCode === "string" ? parsedPayload.refCode.trim() : "";
  const orderId =
    typeof parsedPayload.orderId === "string" ? parsedPayload.orderId.trim() : "";
  const orderTotalNumber =
    typeof parsedPayload.orderTotal === "number"
      ? parsedPayload.orderTotal
      : Number(parsedPayload.orderTotal);
  const currencyCode =
    typeof parsedPayload.currencyCode === "string"
      ? parsedPayload.currencyCode.trim()
      : "";

  if (!sourceEventId || sourceEventId.length > 128) {
    return { ok: false, error: "Invalid sourceEventId." };
  }
  if (!shop) {
    return { ok: false, error: "Missing shop." };
  }
  if (!refCode) {
    return { ok: false, error: "Missing refCode." };
  }
  if (!orderId || orderId.length > 128) {
    return { ok: false, error: "Invalid orderId." };
  }
  if (!Number.isFinite(orderTotalNumber) || orderTotalNumber <= 0) {
    return { ok: false, error: "Invalid orderTotal." };
  }
  if (!currencyCode) {
    return { ok: false, error: "Missing currencyCode." };
  }

  const normalizedShop = normalizeShopDomain(shop);
  if (!normalizedShop) {
    return { ok: false, error: "Invalid shop domain." };
  }

  const normalizedRefCode = normalizeAffiliateCode(refCode);
  if (!normalizedRefCode) {
    return { ok: false, error: "Invalid affiliate code." };
  }

  const normalizedCurrency = parseCurrency(currencyCode);
  if (!normalizedCurrency) {
    return { ok: false, error: "Invalid currency code." };
  }

  return {
    ok: true,
    value: {
      sourceEventId,
      shop: normalizedShop,
      refCode: normalizedRefCode,
      orderId,
      orderName:
        typeof parsedPayload.orderName === "string"
          ? parsedPayload.orderName.trim()
          : undefined,
      checkoutToken:
        typeof parsedPayload.checkoutToken === "string"
          ? parsedPayload.checkoutToken.trim()
          : undefined,
      orderTotal: Number(orderTotalNumber.toFixed(2)),
      currencyCode: normalizedCurrency,
      occurredAt:
        typeof parsedPayload.occurredAt === "string"
          ? parsedPayload.occurredAt
          : undefined,
    },
  };
}

