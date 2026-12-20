import { AdminModuleView } from "@/components/admin/admin-module-view";

export default function AdminBillingPage() {
  return (
    <AdminModuleView
      title="Credits & Billing"
      description="Inspect subscriptions, payment webhooks, refunds, and perform audited credit adjustments."
      columns={["User", "Plan", "Subscription Status", "Balance", "Last Event", "Updated"]}
      capabilities={["Audited adjustments", "Payment events", "Refund tracking", "Subscription states"]}
      emptyMessage="No subscriptions or credit ledger records yet."
    />
  );
}
