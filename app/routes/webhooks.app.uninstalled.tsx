import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import { cleanupShopData } from "../services/shop-cleanup.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, topic } = await authenticate.webhook(request);

  console.log(`Received ${topic} webhook for ${shop}`);

  if (shop) {
    await cleanupShopData(shop);
  }

  return new Response();
};
