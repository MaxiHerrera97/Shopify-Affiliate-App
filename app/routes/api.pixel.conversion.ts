import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { validatePixelConversionPayload } from "../contracts/pixel-conversion.contract.server";
import { processConversionEvent } from "../services/conversion.server";
import { verifyHmacSignature } from "../lib/signature.server";

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Affiliate-Signature",
    "Access-Control-Max-Age": "86400",
    "Content-Type": "application/json",
  };
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  if (request.method.toUpperCase() === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: corsHeaders(),
    });
  }

  return new Response(
    JSON.stringify({
      ok: true,
      message: "Affiliate pixel endpoint is healthy.",
    }),
    {
      status: 200,
      headers: corsHeaders(),
    },
  );
};

export const action = async ({ request }: ActionFunctionArgs) => {
  if (request.method.toUpperCase() === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: corsHeaders(),
    });
  }

  const body = await request.text();
  const signatureHeader = request.headers.get("X-Affiliate-Signature");
  const signingSecret = process.env.PIXEL_SIGNING_SECRET;

  if (signingSecret) {
    const valid = verifyHmacSignature({
      body,
      providedSignature: signatureHeader,
      secret: signingSecret,
    });
    if (!valid) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: "Invalid request signature.",
        }),
        {
          status: 401,
          headers: corsHeaders(),
        },
      );
    }
  }

  let parsedPayload: unknown;
  try {
    parsedPayload = JSON.parse(body);
  } catch (_error) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: "Invalid JSON body.",
      }),
      {
        status: 400,
        headers: corsHeaders(),
      },
    );
  }

  const validated = validatePixelConversionPayload(parsedPayload);
  if (!validated.ok) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: validated.error,
      }),
      {
        status: 422,
        headers: corsHeaders(),
      },
    );
  }

  const result = await processConversionEvent(validated.value);

  if (result.status === "failed") {
    return new Response(
      JSON.stringify({
        ok: false,
        status: result.status,
        error: result.reason,
      }),
      {
        status: 500,
        headers: corsHeaders(),
      },
    );
  }

  if (result.status === "ignored") {
    return new Response(
      JSON.stringify({
        ok: true,
        status: result.status,
        message: result.reason,
      }),
      {
        status: 202,
        headers: corsHeaders(),
      },
    );
  }

  return new Response(
    JSON.stringify({
      ok: true,
      ...result,
    }),
    {
      status: 200,
      headers: corsHeaders(),
    },
  );
};
