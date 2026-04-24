import { normalizeAffiliateCode, parseCommissionRate } from "../lib/domain.server";
import {
  countConversionsForAffiliate,
  createAffiliateForShop,
  deactivateAffiliateForShop,
  deleteAffiliateForShop,
  listAffiliatesByShop,
  updateAffiliateForShop,
} from "../repositories/affiliate.repository.server";

export type AffiliateActionResult = {
  ok: boolean;
  message: string;
};

export async function getAffiliatesViewModel(shop: string) {
  const affiliates = await listAffiliatesByShop(shop);
  return { shop, affiliates };
}

function isForeignKeyConstraintError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2003"
  );
}

export async function handleAffiliateAction(args: {
  shop: string;
  formData: FormData;
}): Promise<AffiliateActionResult> {
  const { shop, formData } = args;
  const intent = String(formData.get("intent") || "");

  if (intent === "create") {
    const code = normalizeAffiliateCode(String(formData.get("code") || ""));
    const name = String(formData.get("name") || "").trim();
    const commissionRate = parseCommissionRate(
      String(formData.get("commissionPercent") || ""),
    );

    if (!code) {
      return {
        ok: false,
        message: "Affiliate code must be 3-64 chars using A-Z, 0-9, _ or -.",
      };
    }
    if (!commissionRate) {
      return {
        ok: false,
        message: "Commission percent must be greater than 0 and lower than 100.",
      };
    }

    try {
      await createAffiliateForShop({
        shop,
        code,
        name: name || null,
        commissionRate,
      });
    } catch (_error) {
      return {
        ok: false,
        message: "Could not create affiliate. The code may already exist.",
      };
    }

    return { ok: true, message: `Affiliate ${code} created.` };
  }

  if (intent === "update") {
    const affiliateId = String(formData.get("affiliateId") || "");
    const name = String(formData.get("name") || "").trim();
    const commissionRate = parseCommissionRate(
      String(formData.get("commissionPercent") || ""),
    );
    const isActiveValue = String(formData.get("isActive") || "");

    if (!affiliateId) {
      return { ok: false, message: "Missing affiliate id." };
    }
    if (!commissionRate) {
      return {
        ok: false,
        message: "Commission percent must be greater than 0 and lower than 100.",
      };
    }

    await updateAffiliateForShop({
      shop,
      affiliateId,
      name: name || null,
      commissionRate,
      isActive: isActiveValue === "on",
    });

    return { ok: true, message: "Affiliate updated." };
  }

  if (intent === "delete") {
    const affiliateId = String(formData.get("affiliateId") || "");
    if (!affiliateId) {
      return { ok: false, message: "Missing affiliate id." };
    }

    const conversionCount = await countConversionsForAffiliate(shop, affiliateId);
    if (conversionCount > 0) {
      await deactivateAffiliateForShop(shop, affiliateId);
      return {
        ok: true,
        message:
          "Affiliate has tracked conversions and cannot be deleted. It was marked as inactive.",
      };
    }

    try {
      const result = await deleteAffiliateForShop(shop, affiliateId);
      if (result.count === 0) {
        return { ok: false, message: "Affiliate not found." };
      }
      return { ok: true, message: "Affiliate deleted." };
    } catch (error) {
      if (isForeignKeyConstraintError(error)) {
        await deactivateAffiliateForShop(shop, affiliateId);
        return {
          ok: true,
          message:
            "Affiliate has tracked conversions and cannot be deleted. It was marked as inactive.",
        };
      }

      throw error;
    }
  }

  return { ok: false, message: "Unsupported action." };
}
