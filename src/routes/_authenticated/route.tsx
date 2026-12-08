import { createFileRoute, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/emissor/app-shell";
import { authenticatedUser } from "@/lib/emissor/auth";
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const user = await authenticatedUser();
    if (!user) throw redirect({ to: "/login", replace: true });
    return { user };
  },
  component: AppShell,
});
