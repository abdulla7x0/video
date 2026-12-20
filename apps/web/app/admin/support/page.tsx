import { AdminModuleView } from "@/components/admin/admin-module-view";

export default function AdminSupportPage() {
  return (
    <AdminModuleView
      title="Support Tickets"
      description="Respond to user complaints, failed generation inquiries, and copyright requests."
      columns={["Ticket ID", "User", "Subject", "Priority", "Status", "Created"]}
      capabilities={["Triage queue", "Assign owner", "Close / reopen"]}
      emptyMessage="No support tickets submitted yet."
    />
  );
}
