import { Suspense } from "react";
import { CreateWorkspace } from "@/components/editor/create-workspace";

export default function CreatePage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-border bg-surface p-8 text-sm text-muted-foreground">
          Loading creation workspace...
        </div>
      }
    >
      <CreateWorkspace />
    </Suspense>
  );
}
