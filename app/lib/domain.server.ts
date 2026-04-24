const MYSHOPIFY_DOMAIN_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9-]*\.myshopify\.com$/;
const AFFILIATE_CODE_REGEX = /^[A-Z0-9_-]{3,64}$/;

export function normalizeShopDomain(rawValue: string): string | null {
  const value = rawValue.trim().toLowerCase();
  if (!MYSHOPIFY_DOMAIN_REGEX.test(value)) {
    return null;
  }

  return value;
}

export function normalizeAffiliateCode(rawValue: string): string | null {
  const value = rawValue.trim().toUpperCase();
  if (!AFFILIATE_CODE_REGEX.test(value)) {
    return null;
  }

  return value;
}

export function parseCommissionRate(rawValue: string): number | null {
  const parsed = Number(rawValue);
  if (!Number.isFinite(parsed)) {
    return null;
  }

  const percentage = parsed / 100;
  if (percentage <= 0 || percentage >= 1) {
    return null;
  }

  return Number(percentage.toFixed(4));
}

export function parseCurrency(rawValue: string): string | null {
  const value = rawValue.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(value)) {
    return null;
  }

  return value;
}

