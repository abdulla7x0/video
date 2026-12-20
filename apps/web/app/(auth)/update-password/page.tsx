import { UpdatePasswordForm } from "@/components/auth/update-password-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { isSupabasePublicConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default function UpdatePasswordPage() {
  return (
    <Card className="border-border/80 bg-surface/95 shadow-xl shadow-black/30">
      <CardHeader className="space-y-2">
        <CardTitle>Choose a new password</CardTitle>
        <CardDescription>Must be at least 8 characters long.</CardDescription>
      </CardHeader>
      <CardContent>
        <UpdatePasswordForm configured={isSupabasePublicConfigured()} />
      </CardContent>
    </Card>
  );
}
