import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { isSupabasePublicConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  const configured = isSupabasePublicConfigured();

  return (
    <Card className="border-border/80 bg-surface/95 shadow-xl shadow-black/30">
      <CardHeader className="space-y-2">
        <CardTitle>Welcome back</CardTitle>
        <CardDescription>Sign in to manage projects, references, and video exports.</CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<p className="text-xs text-muted-foreground">Loading sign-in...</p>}>
          <LoginForm configured={configured} />
        </Suspense>
      </CardContent>
    </Card>
  );
}
