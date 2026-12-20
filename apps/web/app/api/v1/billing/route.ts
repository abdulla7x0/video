import { NextResponse } from "next/server";
import { SERVER_CREDIT_PACKS } from "@ai-video-studio/billing";
import {
  DATABASE_TABLES,
  type CreditTransactionRow,
  type CreditWalletRow,
  type PlanRow,
} from "@ai-video-studio/database";
import { isStripeConfigured } from "@/lib/billing/stripe";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

export async function GET() {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const [walletRes, txRes, subRes, plansRes] = await Promise.all([
    auth.supabase
      .from(DATABASE_TABLES.creditWallets)
      .select("*")
      .eq("user_id", auth.user.id)
      .maybeSingle<CreditWalletRow>(),
    auth.supabase
      .from(DATABASE_TABLES.creditTransactions)
      .select("*")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false })
      .limit(50)
      .returns<CreditTransactionRow[]>(),
    auth.supabase
      .from(DATABASE_TABLES.subscriptions)
      .select("*")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    auth.supabase
      .from(DATABASE_TABLES.plans)
      .select("*")
      .eq("is_active", true)
      .order("monthly_price_cents", { ascending: true })
      .returns<PlanRow[]>(),
  ]);

  return NextResponse.json(
    {
      stripe_configured: isStripeConfigured(),
      wallet: walletRes.data ?? { user_id: auth.user.id, balance: 0 },
      subscription: subRes.data ?? null,
      transactions: txRes.data ?? [],
      plans: plansRes.data ?? [],
      credit_packs: SERVER_CREDIT_PACKS,
    },
    { status: 200 },
  );
}
