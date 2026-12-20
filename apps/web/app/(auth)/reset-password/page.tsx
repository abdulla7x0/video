import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { isSupabasePublicConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default function ResetPasswordPage() {
  return (
    <Card className="border-border/80 bg-surface/95 shadow-xl shadow-black/30">
      <CardHeader className="space-y-2">
        <CardTitle>Reset password</CardTitle>
        <CardDescription>Enter your email to receive a password recovery link.</CardDescription>
      </CardHeader>
      <CardContent>
        <ResetPasswordForm configured={isSupabasePublicConfigured()} />
      </CardContent>
    </Card>
  );
}
