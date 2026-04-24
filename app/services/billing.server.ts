import { getOfflineAccessToken, shopifyAdminGraphql } from "../lib/shopify-admin.server";
import { upsertChargedUsageCharge } from "../repositories/usage-charge.repository.server";

type ActiveSubscriptionsResponse = {
  currentAppInstallation?: {
    activeSubscriptions?: Array<{
      id: string;
      name: string;
      lineItems: Array<{
        id: string;
        plan?: {
          pricingDetails?: {
            __typename?: string;
          };
        };
      }>;
    }>;
  };
};

type UsageRecordMutationResponse = {
  appUsageRecordCreate?: {
    appUsageRecord?: {
      id: string;
    };
    userErrors?: Array<{
      message: string;
    }>;
  };
};

export type UsageChargeAttemptResult =
  | { status: "charged"; usageRecordId: string; subscriptionLineItemId: string }
  | { status: "failed"; errorMessage: string; subscriptionLineItemId?: string }
  | { status: "skipped"; errorMessage: string };

const ACTIVE_SUBSCRIPTIONS_QUERY = `#graphql
  query ActiveUsageSubscriptionLineItem {
    currentAppInstallation {
      activeSubscriptions {
        id
        name
        lineItems {
          id
          plan {
            pricingDetails {
              __typename
            }
          }
        }
      }
    }
  }
`;

const CREATE_USAGE_RECORD_MUTATION = `#graphql
  mutation CreateUsageRecord(
    $subscriptionLineItemId: ID!
    $description: String!
    $price: MoneyInput!
    $idempotencyKey: String!
  ) {
    appUsageRecordCreate(
      subscriptionLineItemId: $subscriptionLineItemId
      description: $description
      price: $price
      idempotencyKey: $idempotencyKey
    ) {
      appUsageRecord {
        id
      }
      userErrors {
        message
      }
    }
  }
`;

async function getUsageSubscriptionLineItemId(
  shop: string,
): Promise<{ id: string } | { error: string }> {
  const accessToken = await getOfflineAccessToken(shop);
  if (!accessToken) {
    return { error: "Missing offline access token." };
  }

  const response = await shopifyAdminGraphql<ActiveSubscriptionsResponse>(
    shop,
    accessToken,
    ACTIVE_SUBSCRIPTIONS_QUERY,
  );

  if (response.errors?.length) {
    return { error: response.errors.map((item) => item.message).join("; ") };
  }

  const activeSubscriptions =
    response.data?.currentAppInstallation?.activeSubscriptions ?? [];

  for (const subscription of activeSubscriptions) {
    const usageLineItem = subscription.lineItems.find(
      (lineItem) => lineItem.plan?.pricingDetails?.__typename === "AppUsagePricing",
    );
    if (usageLineItem) {
      return { id: usageLineItem.id };
    }
  }

  return { error: "No active usage-based subscription line item found." };
}

export async function createUsageChargeForConversion(args: {
  shop: string;
  conversionId: string;
  amount: number;
  currencyCode: string;
  idempotencyKey: string;
  description: string;
}): Promise<UsageChargeAttemptResult> {
  const { shop, conversionId, amount, currencyCode, idempotencyKey, description } = args;

  const lineItemResult = await getUsageSubscriptionLineItemId(shop);
  if ("error" in lineItemResult) {
    return { status: "skipped", errorMessage: lineItemResult.error };
  }

  const accessToken = await getOfflineAccessToken(shop);
  if (!accessToken) {
    return { status: "failed", errorMessage: "Missing offline access token." };
  }

  const mutationResponse = await shopifyAdminGraphql<UsageRecordMutationResponse>(
    shop,
    accessToken,
    CREATE_USAGE_RECORD_MUTATION,
    {
      subscriptionLineItemId: lineItemResult.id,
      description,
      price: {
        amount: Number(amount.toFixed(2)),
        currencyCode,
      },
      idempotencyKey,
    },
  );

  if (mutationResponse.errors?.length) {
    return {
      status: "failed",
      errorMessage: mutationResponse.errors.map((item) => item.message).join("; "),
      subscriptionLineItemId: lineItemResult.id,
    };
  }

  const userErrors = mutationResponse.data?.appUsageRecordCreate?.userErrors ?? [];
  if (userErrors.length) {
    return {
      status: "failed",
      errorMessage: userErrors.map((item) => item.message).join("; "),
      subscriptionLineItemId: lineItemResult.id,
    };
  }

  const usageRecordId = mutationResponse.data?.appUsageRecordCreate?.appUsageRecord?.id;
  if (!usageRecordId) {
    return {
      status: "failed",
      errorMessage: "Usage record was not created.",
      subscriptionLineItemId: lineItemResult.id,
    };
  }

  await upsertChargedUsageCharge({
    shop,
    conversionId,
    subscriptionLineItemId: lineItemResult.id,
    usageRecordId,
    idempotencyKey,
    amount,
    currencyCode,
  });

  return {
    status: "charged",
    usageRecordId,
    subscriptionLineItemId: lineItemResult.id,
  };
}

