import * as React from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset password — OutreachOS" },
      { name: "description", content: "Set a new password for the OutreachOS workspace." },
      { property: "og:title", content: "Reset password — OutreachOS" },
      { property: "og:description", content: "Set a new password for the OutreachOS workspace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPasswordPage,
});

const RECOVERY_MARKER = "outreach-password-recovery";

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [status, setStatus] = React.useState<"checking" | "ready" | "invalid">("checking");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    const hasRecoveryHash = new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery";
    if (hasRecoveryHash) window.sessionStorage.setItem(RECOVERY_MARKER, "true");
    const hasRecoveryMarker = hasRecoveryHash || window.sessionStorage.getItem(RECOVERY_MARKER) === "true";

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" && session) {
        window.sessionStorage.setItem(RECOVERY_MARKER, "true");
        setStatus("ready");
      }
    });

    void supabase.auth.getSession().then(({ data: sessionData }) => {
      if (!active) return;
      setStatus(hasRecoveryMarker && sessionData.session ? "ready" : "invalid");
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const savePassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password !== confirmPassword) {
      toast.error("The passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      window.sessionStorage.removeItem(RECOVERY_MARKER);
      toast.success("Password updated");
      await navigate({ to: "/" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update the password.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground">
            <KeyRound className="size-5" />
          </div>
          <h1 className="text-xl font-semibold text-foreground">Reset your password</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {status === "ready" ? "Choose a new password for your workspace." : "Use the link sent to the workspace email."}
          </p>
        </div>

        {status === "checking" ? (
          <div className="surface-card p-5 text-center text-sm text-muted-foreground">Checking reset link…</div>
        ) : status === "invalid" ? (
          <div className="surface-card space-y-3 p-5 text-center">
            <p className="text-sm text-muted-foreground">This reset link is invalid or has expired. Request a new one to continue.</p>
            <Button asChild className="w-full">
              <Link to="/auth">Back to sign in</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={savePassword} className="surface-card space-y-3 p-5">
            <div className="space-y-1.5">
              <Label htmlFor="new-password">New password</Label>
              <Input
                id="new-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm-password">Confirm new password</Label>
              <Input
                id="confirm-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Saving…" : "Save password"}
            </Button>
          </form>
        )}
      </div>
    </main>
  );
}