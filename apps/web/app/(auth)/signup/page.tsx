import { SignupForm } from "@/components/auth/signup-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { isSupabasePublicConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default function SignupPage() {
  const configured = isSupabasePublicConfigured();

  return (
    <Card className="border-border/80 bg-surface/95 shadow-xl shadow-black/30">
      <CardHeader className="space-y-2">
        <CardTitle>Create your account</CardTitle>
        <CardDescription>Public SaaS registration for AI Video Studio.</CardDescription>
      </CardHeader>
      <CardContent>
        <SignupForm configured={configured} />
      </CardContent>
    </Card>
  );
}
