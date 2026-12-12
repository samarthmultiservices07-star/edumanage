import { createFileRoute } from "@tanstack/react-router";
import { Frame } from "@/components/frame";
import { Splash, Welcome } from "@/components/welcome";
import { useCurrentUserState } from "@/lib/auth/use-current-user";

export const Route = createFileRoute("/_app")({ component: AppLayout });

function AppLayout() {
  const { user, isPending } = useCurrentUserState();
  if (isPending) return <Splash />;
  if (!user) return <Welcome />;
  return <Frame />;
}
