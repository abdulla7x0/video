"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, KeyRound } from "lucide-react";
import type { ProfileRow } from "@ai-video-studio/database";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { IntegrationNotice } from "@/components/ui/integration-notice";

export default function SettingsPage() {
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [apiNotice, setApiNotice] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/v1/profile");
        const data = (await res.json()) as {
          profile?: ProfileRow | null;
          email?: string;
          error?: { message?: string };
        };
        if (!active) return;
        if (!res.ok) {
          setApiNotice(data.error?.message ?? "Profile API unavailable.");
          return;
        }
        setFullName(data.profile?.full_name ?? "");
        setUsername(data.profile?.username ?? "");
        setEmail(data.email ?? null);
      } catch {
        if (active) setApiNotice("Could not reach /api/v1/profile.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setStatusMessage(null);
    try {
      const payload: { full_name?: string; username?: string } = {};
      if (fullName.trim()) payload.full_name = fullName.trim();
      if (username.trim()) payload.username = username.trim();

      const res = await fetch("/api/v1/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setStatusMessage(data.error?.message ?? "Failed to update profile.");
        return;
      }
      setStatusMessage("Profile updated.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your profile details, security preferences, and account deletion.
        </p>
      </div>

      {apiNotice ? (
        <IntegrationNotice
          title="Profile API notice"
          description={apiNotice}
          phase="Phase 3"
        />
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profile details</CardTitle>
          <CardDescription>
            {email ? `Signed in as ${email}` : "Stored in the `profiles` table linked to your account."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="settings-name">Full name</Label>
                <Input
                  id="settings-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your name"
                  disabled={loading || Boolean(apiNotice) || saving}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="settings-username">Username</Label>
                <Input
                  id="settings-username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="handle_name"
                  disabled={loading || Boolean(apiNotice) || saving}
                />
              </div>
            </div>
            {statusMessage ? (
              <p className="text-xs text-secondary">{statusMessage}</p>
            ) : null}
            <Button
              type="submit"
              variant="secondary"
              disabled={loading || Boolean(apiNotice) || saving}
            >
              {saving ? "Saving..." : "Save changes"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-emerald-500/25 bg-emerald-500/5">
        <CardHeader className="flex-row items-center justify-between gap-4 space-y-0">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyRound className="h-4 w-4 text-emerald-300" />
              Bring Your Own API Keys
            </CardTitle>
            <CardDescription>
              Connect Google Gemini (free tier, no card), ElevenLabs, or fal.ai with live
              connection testing and step-by-step setup guides.
            </CardDescription>
          </div>
          <Link
            href="/dashboard/api-keys"
            className={buttonVariants({ variant: "accent", size: "sm" })}
          >
            Manage keys
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>
      </Card>

      <Card className="border-red-500/20">
        <CardHeader>
          <CardTitle className="text-base text-red-200">Account &amp; data deletion</CardTitle>
          <CardDescription>
            Permanently remove your profile, projects, and privately stored reference files.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" disabled>
            Request account deletion (Phase 4+)
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
