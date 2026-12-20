"use client";

import { useEffect, useState } from "react";
import type { GenerationJobRow } from "@ai-video-studio/database";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminJobsPage() {
  const [jobs, setJobs] = useState<GenerationJobRow[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/v1/admin/jobs");
        const json = (await res.json()) as {
          jobs?: GenerationJobRow[];
          error?: { message?: string };
        };
        if (!active) return;
        if (!res.ok) {
          setNotice(json.error?.message ?? "Admin jobs API unavailable.");
          return;
        }
        setJobs(json.jobs ?? []);
      } catch {
        if (active) setNotice("Could not reach /api/v1/admin/jobs.");
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Generation Jobs</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Inspect queued, active, failed, cancelled, and completed jobs across all users.
        </p>
      </div>

      {notice ? (
        <p className="rounded-xl border border-border bg-surface px-4 py-3 text-xs text-muted-foreground">
          {notice}
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent jobs ({jobs.length})</CardTitle>
          <CardDescription>Protected server-side by `requireApiAdmin()`.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <th className="py-2.5 pr-4 font-medium">Job ID</th>
                  <th className="py-2.5 pr-4 font-medium">Stage</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 pr-4 font-medium">Est. Credits</th>
                  <th className="py-2.5 pr-4 font-medium">Error</th>
                  <th className="py-2.5 font-medium">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {jobs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-muted-foreground">
                      No generation jobs loaded.
                    </td>
                  </tr>
                ) : (
                  jobs.map((job) => (
                    <tr key={job.id}>
                      <td className="py-3 pr-4 font-mono text-[11px] text-foreground">
                        {job.id.slice(0, 8)}…
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground">{job.stage ?? "—"}</td>
                      <td className="py-3 pr-4">
                        <Badge
                          variant={
                            job.status === "completed"
                              ? "success"
                              : job.status === "failed"
                                ? "danger"
                                : "muted"
                          }
                        >
                          {job.status}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground">
                        {job.estimated_credits ?? "—"}
                      </td>
                      <td className="max-w-xs truncate py-3 pr-4 text-red-300/90">
                        {job.error_message ?? "—"}
                      </td>
                      <td className="py-3 text-muted-foreground">
                        {new Date(job.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
