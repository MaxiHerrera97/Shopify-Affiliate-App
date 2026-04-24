import { apiVersion } from "../shopify.server";
import prisma from "../db.server";

type GraphQLErrorShape = {
  message?: string;
  extensions?: {
    code?: string;
  };
};

type GraphQLResponseShape<TData> = {
  data?: TData;
  errors?: GraphQLErrorShape[];
};

async function sleep(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

function isThrottleError(responseStatus: number, errors?: GraphQLErrorShape[]) {
  if (responseStatus === 429) {
    return true;
  }

  if (!errors?.length) {
    return false;
  }

  return errors.some(
    (error) =>
      error.extensions?.code === "THROTTLED" ||
      error.message?.toLowerCase().includes("throttled") ||
      error.message?.toLowerCase().includes("rate limit"),
  );
}

export async function getOfflineAccessToken(shop: string) {
  const session = await prisma.session.findFirst({
    where: {
      shop,
      isOnline: false,
    },
    orderBy: {
      id: "desc",
    },
  });

  if (!session?.accessToken) {
    return null;
  }

  return session.accessToken;
}

export async function shopifyAdminGraphql<TData>(
  shop: string,
  accessToken: string,
  query: string,
  variables?: Record<string, unknown>,
): Promise<GraphQLResponseShape<TData>> {
  const endpoint = `https://${shop}/admin/api/${String(apiVersion)}/graphql.json`;

  let attempt = 0;
  const maxAttempts = 5;

  while (attempt < maxAttempts) {
    attempt += 1;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": accessToken,
      },
      body: JSON.stringify({
        query,
        variables,
      }),
    });

    const payload = (await response.json()) as GraphQLResponseShape<TData>;

    if (!isThrottleError(response.status, payload.errors)) {
      return payload;
    }

    if (attempt >= maxAttempts) {
      return payload;
    }

    const backoffMs = Math.min(250 * 2 ** attempt, 2000);
    await sleep(backoffMs);
  }

  return {
    errors: [{ message: "Unexpected retry exhaustion in shopifyAdminGraphql." }],
  };
}

