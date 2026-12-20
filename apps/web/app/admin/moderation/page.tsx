import { AdminModuleView } from "@/components/admin/admin-module-view";

export default function AdminModerationPage() {
  return (
    <AdminModuleView
      title="Moderation"
      description="Review reported content, rights complaints, and potential platform abuse."
      columns={["Report ID", "Target", "Reason", "Reporter", "Status", "Created"]}
      capabilities={["Flag review", "Takedown workflow", "Abuse escalation"]}
      emptyMessage="No moderation reports in queue."
    />
  );
}
