import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { IntegrationNotice } from "@/components/ui/integration-notice";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Account profile, default output preferences, privacy controls, and deletion options.
        </p>
      </div>

      <IntegrationNotice
        title="Profile persistence pending"
        description="Account updates and data deletion actions connect to Supabase Auth and PostgreSQL in Phase 3."
        phase="Phase 3"
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profile details</CardTitle>
          <CardDescription>Stored in the `profiles` table linked to your account.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="settings-name">Full name</Label>
              <Input id="settings-name" placeholder="Your name" disabled />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="settings-username">Username</Label>
              <Input id="settings-username" placeholder="@handle" disabled />
            </div>
          </div>
          <Button variant="secondary" disabled>
            Save changes (Phase 3)
          </Button>
        </CardContent>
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
            Request account deletion (Phase 3+)
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
