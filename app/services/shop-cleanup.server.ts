import { deleteAllShopAffiliates } from "../repositories/affiliate.repository.server";
import { deleteAllShopConversions } from "../repositories/conversion.repository.server";
import { deleteAllShopSessions } from "../repositories/session.repository.server";
import { deleteShopSettings } from "../repositories/shop-settings.repository.server";
import { deleteAllShopUsageCharges } from "../repositories/usage-charge.repository.server";

export async function cleanupShopData(shop: string) {
  await Promise.all([
    deleteAllShopUsageCharges(shop),
    deleteAllShopConversions(shop),
    deleteAllShopAffiliates(shop),
    deleteShopSettings(shop),
    deleteAllShopSessions(shop),
  ]);
}

