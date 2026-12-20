import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { IntegrationNotice } from "@/components/ui/integration-notice";

export default function LoginPage() {
  return (
    <Card className="border-border/80 bg-surface/95 shadow-xl shadow-black/30">
      <CardHeader className="space-y-2">
        <CardTitle>Welcome back</CardTitle>
        <CardDescription>Sign in to manage projects, references, and video exports.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <IntegrationNotice
          title="Auth not yet wired"
          description="Supabase Auth (email, Google OAuth, password reset) connects in Phase 3."
          phase="Phase 3"
        />
        <form className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="login-email">Email</Label>
            <Input id="login-email" type="email" placeholder="you@example.com" disabled />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="login-password">Password</Label>
            <Input id="login-password" type="password" placeholder="••••••••" disabled />
          </div>
          <Button type="button" variant="accent" className="w-full" disabled>
            Sign in (Phase 3)
          </Button>
          <Button type="button" variant="outline" className="w-full" disabled>
            Continue with Google (Phase 3)
          </Button>
        </form>
        <p className="text-center text-xs text-muted-foreground">
          New here?{" "}
          <Link href="/signup" className="text-secondary hover:underline">
            Preview registration
          </Link>{" "}
          ·{" "}
          <Link href="/dashboard" className="text-muted-foreground hover:text-foreground">
            Open dashboard shell
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
