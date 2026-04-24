import type { LoaderFunctionArgs } from "react-router";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const now = new Date().toISOString();

  return new Response(
    JSON.stringify({
      ok: true,
      service: "affiliate-engine",
      timestamp: now,
      method: request.method,
    }),
    {
      headers: {
        "Content-Type": "application/json",
      },
    },
  );
};

