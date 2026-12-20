import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createStripePaymentProvider, isStripeConfigured } from "@/lib/billing/stripe";
import { getServerEnv } from "@/lib/env";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

const portalRequestSchema = z.object({
  customerId: z.string().trim().min(3),
});

export async function POST(request: NextRequest) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  if (!isStripeConfigured()) {
    return NextResponse.json(
      { error: { code: "STRIPE_NOT_CONFIGURED", message: "STRIPE_SECRET_KEY is not configured." } },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Request body must be valid JSON." } },
      { status: 400 },
    );
  }

  const parsed = portalRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "customerId is required." } },
      { status: 400 },
    );
  }

  const returnUrl = `${getServerEnv().NEXT_PUBLIC_APP_URL.replace(/\/$/, "")}/dashboard/billing`;
  const session = await createStripePaymentProvider().createBillingPortalSession({
    customerId: parsed.data.customerId,
    returnUrl,
  });

  return NextResponse.json({ portal_url: session.url }, { status: 200 });
}
