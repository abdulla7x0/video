import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { IntegrationNotice } from "@/components/ui/integration-notice";

export default function SignupPage() {
  return (
    <Card className="border-border/80 bg-surface/95 shadow-xl shadow-black/30">
      <CardHeader className="space-y-2">
        <CardTitle>Create your account</CardTitle>
        <CardDescription>Public SaaS registration for AI Video Studio.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <IntegrationNotice
          title="Registration pending"
          description="Supabase user creation, profile rows, and credit wallet provisioning connect in Phase 3."
          phase="Phase 3"
        />
        <form className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="signup-name">Full name</Label>
            <Input id="signup-name" placeholder="Alex Rivera" disabled />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="signup-email">Email</Label>
            <Input id="signup-email" type="email" placeholder="you@example.com" disabled />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="signup-password">Password</Label>
            <Input id="signup-password" type="password" placeholder="At least 8 characters" disabled />
          </div>
          <Button type="button" variant="accent" className="w-full" disabled>
            Create account (Phase 3)
          </Button>
        </form>
        <p className="text-center text-xs text-muted-foreground">
          By registering you agree to the{" "}
          <Link href="/terms" className="text-secondary hover:underline">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="text-secondary hover:underline">
            Privacy Policy
          </Link>
          . Already have an account?{" "}
          <Link href="/login" className="text-secondary hover:underline">
            Log in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
