import * as React from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Mail } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — OutreachOS" },
      { name: "description", content: "Sign in to your outreach workspace to manage prospects, campaigns and connected inboxes." },
      { property: "og:title", content: "Sign in — OutreachOS" },
      { property: "og:description", content: "Access your outreach CRM and email campaign dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [password, setPassword] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [resetBusy, setResetBusy] = React.useState(false);

  React.useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/" });
    });
  }, [navigate]);

  const unlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: WORKSPACE_EMAIL, password });
      if (error) throw error;
      await navigate({ to: "/" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  };

  const requestPasswordReset = async () => {
    setResetBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(WORKSPACE_EMAIL, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      toast.success("Password reset link sent", {
        description: `Check the workspace email, ${WORKSPACE_EMAIL}.`,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send a password reset link.");
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground">
            <Mail className="size-5" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">OutreachOS</h1>
          <p className="mt-1 text-sm text-muted-foreground">Enter the workspace password</p>
        </div>
        <form onSubmit={unlock} className="surface-card space-y-3 p-5">
          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" required autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <Button type="submit" className="w-full" disabled={busy}>
            Enter
          </Button>
          <Button type="button" variant="link" className="w-full" onClick={requestPasswordReset} disabled={resetBusy}>
            {resetBusy ? "Sending reset link…" : "Forgot password?"}
          </Button>
        </form>
      </div>
    </main>
  );
}

const WORKSPACE_EMAIL = "webd2086@gmail.com";
