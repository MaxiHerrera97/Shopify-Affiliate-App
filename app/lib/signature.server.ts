import { createHmac, timingSafeEqual } from "node:crypto";

function normalizeSignature(value: string) {
  const normalized = value.trim().toLowerCase();
  if (normalized.startsWith("sha256=")) {
    return normalized.slice("sha256=".length);
  }

  return normalized;
}

export function verifyHmacSignature(options: {
  body: string;
  providedSignature: string | null;
  secret: string;
}) {
  const { body, providedSignature, secret } = options;
  if (!providedSignature) {
    return false;
  }

  const expected = createHmac("sha256", secret).update(body).digest("hex");
  const provided = normalizeSignature(providedSignature);

  if (!/^[a-f0-9]+$/.test(provided) || provided.length !== expected.length) {
    return false;
  }

  return timingSafeEqual(Buffer.from(provided), Buffer.from(expected));
}

