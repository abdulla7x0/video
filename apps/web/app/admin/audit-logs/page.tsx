import { AdminModuleView } from "@/components/admin/admin-module-view";

export default function AdminAuditLogsPage() {
  return (
    <AdminModuleView
      title="Audit Logs"
      description="Immutable log of sensitive administrative actions including credit adjustments and suspensions."
      columns={["Timestamp", "Admin", "Action", "Target", "Details"]}
      capabilities={["Immutable trail", "Actor filtering", "Exportable logs"]}
      emptyMessage="No administrative audit events recorded yet."
    />
  );
}
