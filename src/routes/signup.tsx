import { createFileRoute, Navigate } from "@tanstack/react-router";
import { AuthScreen, EmailAuthForm } from "@/components/auth-screen";
import { Splash } from "@/components/welcome";
import { useCurrentUserState } from "@/lib/auth/use-current-user";

export const Route = createFileRoute("/signup")({ component: SignupPage });

function SignupPage() {
  const { user, isPending } = useCurrentUserState();
  if (isPending) return <Splash />;
  if (user) return <Navigate to="/desk" />;
  return (
    <AuthScreen title="Create account" lede="The first account becomes the admin. You will name the school next.">
      <EmailAuthForm mode="up" />
    </AuthScreen>
  );
}
