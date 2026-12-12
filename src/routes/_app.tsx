import { createFileRoute, Navigate, Outlet, useRouterState } from "@tanstack/react-router";
import { Frame } from "@/components/frame";
import { Splash } from "@/components/welcome";
import { useCurrentUserState } from "@/lib/auth/use-current-user";

export const Route = createFileRoute("/_app")({ component: AppLayout });

function AppLayout() {
  const { user, isPending } = useCurrentUserState();
  const path = useRouterState({ select: (s) => s.location.pathname });
  if (path === "/") return <Outlet />;
  if (isPending) return <Splash />;
  if (!user) return <Navigate to="/login" />;
  return <Frame />;
}
