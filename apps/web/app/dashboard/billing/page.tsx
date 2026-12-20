"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Coins, CreditCard, Receipt } from "lucide-react";
import type { CreditPackDefinition } from "@ai-video-studio/billing";
import type { CreditTransactionRow, PlanRow } from "@ai-video-studio/database";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { IntegrationNotice } from "@/components/ui/integration-notice";

interface BillingSummaryResponse {
  stripe_configured: boolean;
  wallet: { balance: number };
  subscription: { status: string; provider?: string | null } | null;
  transactions: CreditTransactionRow[];
  plans: PlanRow[];
  credit_packs: CreditPackDefinition[];
  error?: { message?: string };
}

export default function BillingPage() {
  const [data, setData] = useState<BillingSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [apiNotice, setApiNotice] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [busyPack, setBusyPack] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/v1/billing");
        const json = (await res.json()) as BillingSummaryResponse;
        if (!active) return;
        if (!res.ok) {
          setApiNotice(json.error?.message ?? "Billing API unavailable.");
          return;
        }
        setData(json);
      } catch {
        if (active) setApiNotice("Could not reach /api/v1/billing.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function handleBuyPack(packId: string) {
    setBusyPack(packId);
    setActionMessage(null);
    try {
      const res = await fetch("/api/v1/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "credit_pack", packId }),
      });
      const json = (await res.json()) as { checkout_url?: string; error?: { message?: string } };
      if (!res.ok || !json.checkout_url) {
        setActionMessage(json.error?.message ?? "Could not start checkout.");
        return;
      }
      window.location.assign(json.checkout_url);
    } finally {
      setBusyPack(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Credits &amp; Billing
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Current plan, server-side credit wallet, usage ledger, and credit pack checkout.
          </p>
        </div>
        <Link href="/pricing" className={buttonVariants({ variant: "outline", size: "sm" })}>
          Compare plans
        </Link>
      </div>

      {apiNotice ? (
        <IntegrationNotice title="Billing API notice" description={apiNotice} phase="Phase 9" />
      ) : data && !data.stripe_configured ? (
        <IntegrationNotice
          title="Stripe not configured"
          description="Set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET in .env.local to activate checkout and webhook credit grants."
          phase="Setup Required"
        />
      ) : null}

      {actionMessage ? (
        <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
          {actionMessage}
        </p>
      ) : null}

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="space-y-2 p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Current subscription</span>
              <CreditCard className="h-4 w-4 text-secondary" />
            </div>
            <p className="text-xl font-semibold text-foreground">
              {loading ? "…" : (data?.subscription?.status ?? "Free / None")}
            </p>
            <Badge variant={data?.subscription?.status === "active" ? "success" : "muted"}>
              {data?.subscription?.provider ?? "No active provider"}
            </Badge>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-2 p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Available credits</span>
              <Coins className="h-4 w-4 text-primary" />
            </div>
            <p className="text-xl font-semibold text-foreground">
              {loading ? "…" : data ? data.wallet.balance.toLocaleString() : "—"}
            </p>
            <p className="text-[11px] text-muted-foreground">Updated only by server-side RPC</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-2 p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Credit packs</span>
              <Receipt className="h-4 w-4 text-secondary" />
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {(data?.credit_packs ?? []).map((pack) => (
                <Button
                  key={pack.packId}
                  variant="secondary"
                  size="sm"
                  disabled={!data?.stripe_configured || busyPack === pack.packId}
                  onClick={() => handleBuyPack(pack.packId)}
                >
                  {busyPack === pack.packId
                    ? "Redirecting..."
                    : `${pack.credits} ($${(pack.priceCentsUsd / 100).toFixed(0)})`}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Credit transaction ledger</CardTitle>
          <CardDescription>
            Idempotent grants, reservations, refunds, and credit pack purchases.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <th className="py-2.5 pr-4 font-medium">Date</th>
                  <th className="py-2.5 pr-4 font-medium">Type</th>
                  <th className="py-2.5 pr-4 font-medium">Description</th>
                  <th className="py-2.5 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {!data || data.transactions.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-muted-foreground">
                      No credit transactions recorded yet.
                    </td>
                  </tr>
                ) : (
                  data.transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2.5 pr-4 text-muted-foreground">
                        {new Date(tx.created_at).toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-4">
                        <Badge variant="muted">{tx.type}</Badge>
                      </td>
                      <td className="py-2.5 pr-4 text-foreground">{tx.description ?? "—"}</td>
                      <td
                        className={`py-2.5 text-right font-medium ${tx.amount >= 0 ? "text-emerald-300" : "text-amber-300"}`}
                      >
                        {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
