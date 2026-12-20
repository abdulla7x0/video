import { AdminModuleView } from "@/components/admin/admin-module-view";

export default function AdminProjectsPage() {
  return (
    <AdminModuleView
      title="Projects"
      description="Inspect user projects, chosen studios, and generation pipeline states."
      columns={["Project", "Owner", "Studio", "Status", "Updated"]}
      capabilities={["Inspect state", "Filter by studio", "View linked jobs"]}
      emptyMessage="No projects stored yet."
    />
  );
}
