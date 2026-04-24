export const USAGE_PLAN = "Affiliate Usage Plan";
export const SERVICE_FEE_RATE = 0.05;
export const DEFAULT_CAPPED_AMOUNT = Number(process.env.DEFAULT_CAPPED_AMOUNT ?? 100);
export const BILLING_CURRENCY = (process.env.BILLING_CURRENCY ?? "USD").toUpperCase();
export const BILLING_TEST_MODE = process.env.BILLING_TEST_MODE !== "false";

