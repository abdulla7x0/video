import { AdminModuleView } from "@/components/admin/admin-module-view";

export default function AdminAnalyticsPage() {
  return (
    <AdminModuleView
      title="Analytics"
      description="Track signups, completed renders, failure rates, provider spend, and gross margin."
      columns={["Period", "New Users", "Completed Videos", "Failures", "Est. AI Cost", "Revenue"]}
      capabilities={["Cohort trends", "Provider cost breakdown", "Margin monitoring"]}
      emptyMessage="Analytics rollups connect once jobs and billing tables are populated."
    />
  );
}
