import {register} from "@shopify/web-pixels-extension";

const STORAGE_KEY = "affiliate_ref_code_v1";
const REF_PARAM = "ref";

function normalizeRefCode(value: string | null | undefined) {
  if (!value) return null;

  const normalized = value.trim().toUpperCase();
  if (!/^[A-Z0-9_-]{3,64}$/.test(normalized)) {
    return null;
  }

  return normalized;
}

function extractRefCodeFromHref(href: string | undefined) {
  if (!href) return null;

  try {
    const url = new URL(href);
    return normalizeRefCode(url.searchParams.get(REF_PARAM));
  } catch (_error) {
    return null;
  }
}

function toHex(buffer: ArrayBuffer) {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function createHmacSignature(body: string, secret: string) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(body));
  return toHex(signature);
}

register(({ analytics, browser, settings }) => {
  const appUrl = typeof settings.appUrl === "string" ? settings.appUrl.trim() : "";
  const shopDomain =
    typeof settings.shopDomain === "string" ? settings.shopDomain.trim().toLowerCase() : "";
  const signingSecret =
    typeof settings.signingSecret === "string" ? settings.signingSecret.trim() : "";

  analytics.subscribe("page_viewed", async (event) => {
    const href = event.context?.document?.location?.href;
    const refCode = extractRefCodeFromHref(href);
    if (!refCode) return;

    await browser.localStorage.setItem(STORAGE_KEY, refCode);
    await browser.sessionStorage.setItem(STORAGE_KEY, refCode);
  });

  analytics.subscribe("checkout_completed", async (event) => {
    if (!appUrl || !shopDomain) return;

    const refCode = normalizeRefCode(
      (await browser.sessionStorage.getItem(STORAGE_KEY)) ||
        (await browser.localStorage.getItem(STORAGE_KEY)),
    );
    if (!refCode) return;

    const checkout = event.data?.checkout;
    const totalRaw = checkout?.totalPrice?.amount ?? "0";
    const orderTotal = Number(totalRaw);
    if (!Number.isFinite(orderTotal) || orderTotal <= 0) return;

    const orderId = checkout?.order?.id || checkout?.token || event.id;
    const currencyCode = checkout?.totalPrice?.currencyCode || "USD";
    const endpoint = `${appUrl.replace(/\/$/, "")}/api/pixel/conversion`;

    const payload = {
      sourceEventId: event.id,
      shop: shopDomain,
      refCode,
      orderId,
      orderName: orderId,
      checkoutToken: checkout?.token || undefined,
      orderTotal: Number(orderTotal.toFixed(2)),
      currencyCode,
      occurredAt: event.timestamp,
    };

    const body = JSON.stringify(payload);
    const signature =
      signingSecret.length >= 8 ? await createHmacSignature(body, signingSecret) : "";

    await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(signature ? { "X-Affiliate-Signature": signature } : {}),
      },
      body,
      keepalive: true,
    });
  });
});
