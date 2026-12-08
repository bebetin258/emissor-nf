import { createFileRoute, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/emissor/app-shell";
// Fail closed until the existing backend is connected. No simulated session grants access.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: () => { throw redirect({ to: "/login", replace: true }); },
  component: AppShell,
});
