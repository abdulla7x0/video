"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface AuditLogRow {
  id: string;
  admin_user_id: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/v1/admin/audit-logs");
        const json = (await res.json()) as { logs?: AuditLogRow[]; error?: { message?: string } };
        if (!active) return;
        if (!res.ok) {
          setNotice(json.error?.message ?? "Audit logs API unavailable.");
          return;
        }
        setLogs(json.logs ?? []);
      } catch {
        if (active) setNotice("Could not reach /api/v1/admin/audit-logs.");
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
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Audit Logs</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Immutable log of sensitive administrative actions including credit adjustments and account
          suspensions.
        </p>
      </div>

      {notice ? (
        <p className="rounded-xl border border-border bg-surface px-4 py-3 text-xs text-muted-foreground">
          {notice}
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent audit entries ({logs.length})</CardTitle>
          <CardDescription>Protected server-side by `requireApiAdmin()`.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <th className="py-2.5 pr-4 font-medium">Timestamp</th>
                  <th className="py-2.5 pr-4 font-medium">Action</th>
                  <th className="py-2.5 pr-4 font-medium">Target</th>
                  <th className="py-2.5 font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-muted-foreground">
                      No administrative audit events recorded yet.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-3 pr-4 text-muted-foreground">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant="secondary">{log.action}</Badge>
                      </td>
                      <td className="py-3 pr-4 font-mono text-[11px] text-foreground">
                        {log.target_type}:{log.target_id?.slice(0, 8) ?? "—"}
                      </td>
                      <td className="max-w-sm truncate py-3 font-mono text-[11px] text-muted-foreground">
                        {JSON.stringify(log.details)}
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
