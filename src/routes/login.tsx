import { createFileRoute, Navigate } from "@tanstack/react-router";
import { AuthScreen, EmailAuthForm } from "@/components/auth-screen";
import { Splash } from "@/components/welcome";
import { useCurrentUserState } from "@/lib/auth/use-current-user";

export const Route = createFileRoute("/login")({ component: LoginPage });

function LoginPage() {
  const { user, isPending } = useCurrentUserState();
  if (isPending) return <Splash />;
  if (user) return <Navigate to="/desk" />;
  return (
    <AuthScreen title="Sign in" lede="Use the email you created for this institution.">
      <EmailAuthForm mode="in" />
    </AuthScreen>
  );
}
