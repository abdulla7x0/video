"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface AdminUserRow {
  id: string;
  username: string | null;
  full_name: string | null;
  role: string;
  status: "active" | "suspended" | "deleted";
  created_at: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/v1/admin/users");
        const json = (await res.json()) as { users?: AdminUserRow[]; error?: { message?: string } };
        if (!active) return;
        if (!res.ok) {
          setNotice(json.error?.message ?? "Admin users API unavailable.");
          return;
        }
        setUsers(json.users ?? []);
      } catch {
        if (active) setNotice("Could not reach /api/v1/admin/users.");
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function toggleStatus(user: AdminUserRow) {
    const nextStatus = user.status === "suspended" ? "active" : "suspended";
    const res = await fetch(`/api/v1/admin/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: nextStatus,
        reason: `Admin toggled account status to ${nextStatus}`,
      }),
    });
    if (res.ok) {
      setUsers((prev) =>
        prev.map((row) => (row.id === user.id ? { ...row, status: nextStatus } : row)),
      );
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Users</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Inspect, suspend, and restore registered creator accounts with audit logging.
        </p>
      </div>

      {notice ? (
        <p className="rounded-xl border border-border bg-surface px-4 py-3 text-xs text-muted-foreground">
          {notice}
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Registered accounts ({users.length})</CardTitle>
          <CardDescription>Protected server-side by `requireApiAdmin()`.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <th className="py-2.5 pr-4 font-medium">Name</th>
                  <th className="py-2.5 pr-4 font-medium">Username</th>
                  <th className="py-2.5 pr-4 font-medium">Role</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 pr-4 font-medium">Joined</th>
                  <th className="py-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-muted-foreground">
                      No user accounts loaded.
                    </td>
                  </tr>
                ) : (
                  users.map((user) => (
                    <tr key={user.id}>
                      <td className="py-3 pr-4 font-medium text-foreground">
                        {user.full_name ?? "—"}
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground">{user.username ?? "—"}</td>
                      <td className="py-3 pr-4">
                        <Badge variant="secondary">{user.role}</Badge>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={user.status === "active" ? "success" : "danger"}>
                          {user.status}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground">
                        {new Date(user.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 text-right">
                        <Button variant="outline" size="sm" onClick={() => toggleStatus(user)}>
                          {user.status === "suspended" ? "Restore" : "Suspend"}
                        </Button>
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
