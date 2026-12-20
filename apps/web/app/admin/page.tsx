"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface AdminOverviewResponse {
  metrics: {
    totalUsers: number;
    totalProjects: number;
    totalJobs: number;
    completedJobs: number;
    failedJobs: number;
  };
  providersConfigured: Record<string, boolean>;
  error?: { message?: string };
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/v1/admin/overview");
        const json = (await res.json()) as AdminOverviewResponse;
        if (!active) return;
        if (!res.ok) {
          setNotice(json.error?.message ?? "Admin overview API unavailable.");
          return;
        }
        setData(json);
      } catch {
        if (active) setNotice("Could not reach /api/v1/admin/overview.");
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const cards = [
    { label: "Total registered users", value: data ? String(data.metrics.totalUsers) : "—" },
    { label: "Total projects", value: data ? String(data.metrics.totalProjects) : "—" },
    { label: "Total generation jobs", value: data ? String(data.metrics.totalJobs) : "—" },
    { label: "Videos completed", value: data ? String(data.metrics.completedJobs) : "—" },
    { label: "Failed generations", value: data ? String(data.metrics.failedJobs) : "—" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Admin Overview</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Live operational metrics loaded from server-side RBAC-protected `/api/v1/admin/overview`.
        </p>
      </div>

      {notice ? (
        <p className="rounded-xl border border-border bg-surface px-4 py-3 text-xs text-muted-foreground">
          {notice}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardContent className="p-5">
              <p className="text-xs text-muted-foreground">{card.label}</p>
              <p className="mt-2.5 text-2xl font-semibold text-foreground">{card.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {data ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Provider configuration flags</CardTitle>
            <CardDescription>Boolean flags only — API keys are never sent to the browser.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {Object.entries(data.providersConfigured).map(([key, configured]) => (
              <Badge key={key} variant={configured ? "success" : "muted"}>
                {key}: {configured ? "configured" : "unset"}
              </Badge>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
