import { getDashboardMetrics, getRecentConversions } from "../repositories/conversion.repository.server";
import { getShopCurrencyCode } from "../repositories/shop-settings.repository.server";

export async function getDashboardViewModel(shop: string) {
  const [metrics, recentConversions, currencyCode] = await Promise.all([
    getDashboardMetrics(shop),
    getRecentConversions(shop, 10),
    getShopCurrencyCode(shop),
  ]);

  return {
    shop,
    metrics: {
      ...metrics,
      currencyCode,
    },
    recentConversions,
  };
}

