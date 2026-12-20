import Link from "next/link";
import { Coins, CreditCard, Receipt } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { IntegrationNotice } from "@/components/ui/integration-notice";

export default function BillingPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Credits &amp; Billing
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Current plan, server-side credit wallet, usage ledger, and subscription management.
          </p>
        </div>
        <Link href="/pricing" className={buttonVariants({ variant: "outline", size: "sm" })}>
          Compare plans
        </Link>
      </div>

      <IntegrationNotice
        title="Billing & ledger not active"
        description="Atomic PostgreSQL credit reservations, refunds, Stripe checkout, and verified webhooks connect in Phase 9."
        phase="Phase 9"
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="space-y-2 p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Current plan</span>
              <CreditCard className="h-4 w-4 text-secondary" />
            </div>
            <p className="text-xl font-semibold text-foreground">—</p>
            <Badge variant="muted">Not connected</Badge>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-2 p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Available credits</span>
              <Coins className="h-4 w-4 text-primary" />
            </div>
            <p className="text-xl font-semibold text-foreground">—</p>
            <p className="text-[11px] text-muted-foreground">Updated only by server-side RPC</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-2 p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Billing portal</span>
              <Receipt className="h-4 w-4 text-secondary" />
            </div>
            <Button variant="secondary" size="sm" disabled className="mt-1">
              Open portal (Phase 9)
            </Button>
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
              <tbody>
                <tr>
                  <td colSpan={4} className="py-10 text-center text-muted-foreground">
                    No credit transactions recorded yet.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
