import { AdminModuleView } from "@/components/admin/admin-module-view";

export default function AdminUsersPage() {
  return (
    <AdminModuleView
      title="Users"
      description="Search, inspect, suspend, and restore registered creator accounts."
      columns={["User", "Email", "Role", "Status", "Credits", "Created"]}
      capabilities={["Search users", "View profile", "Suspend / restore", "Role management"]}
      emptyMessage="No user accounts loaded yet."
    />
  );
}
