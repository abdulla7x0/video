"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { IntegrationNotice } from "@/components/ui/integration-notice";

export function ResetPasswordForm({ configured }: { configured: boolean }) {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!configured) return;

    setSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const supabase = createBrowserSupabaseClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/update-password`;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
      if (error) {
        setErrorMessage(error.message);
        return;
      }
      setSuccessMessage("If an account exists for that email, a reset link has been sent.");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not send reset email.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      {!configured ? (
        <IntegrationNotice
          title="Supabase env vars missing"
          description="Configure Supabase in .env.local to enable password reset emails."
          phase="Setup Required"
        />
      ) : null}
      {errorMessage ? (
        <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
          {errorMessage}
        </div>
      ) : null}
      {successMessage ? (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
          {successMessage}
        </div>
      ) : null}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="reset-email">Account email</Label>
          <Input
            id="reset-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            disabled={!configured || submitting}
          />
        </div>
        <Button type="submit" variant="accent" className="w-full" disabled={!configured || submitting}>
          {submitting ? "Sending link..." : "Send reset link"}
        </Button>
      </form>
      <p className="text-center text-xs text-muted-foreground">
        <Link href="/login" className="text-secondary hover:underline">
          ← Back to sign in
        </Link>
      </p>
    </div>
  );
}
