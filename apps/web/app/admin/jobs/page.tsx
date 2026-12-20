import { AdminModuleView } from "@/components/admin/admin-module-view";

export default function AdminJobsPage() {
  return (
    <AdminModuleView
      title="Generation Jobs"
      description="Monitor queued, active, retrying, failed, and completed jobs across the pipeline."
      columns={["Job ID", "Project", "Stage", "Status", "Reserved Credits", "Actual Cost", "Created"]}
      capabilities={["Retry stage", "Cancel job", "Investigate logs", "Refund audit"]}
      emptyMessage="No generation jobs queued yet."
    />
  );
}
