import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Dashboard } from "@/components/emissor/dashboard";
import { pageHead } from "@/lib/emissor/head";
import { getDashboard } from "@/lib/emissor/dashboard.functions";
function dashboardQuery() {
  const agora = new Date();
  const inicio = new Date(agora.getFullYear(), agora.getMonth(), 1).toISOString();
  const fim = new Date(agora.getFullYear(), agora.getMonth() + 1, 1).toISOString();
  return queryOptions({ queryKey: ["dashboard", inicio, fim], queryFn: () => getDashboard({ data: { inicio, fim } }), staleTime: 30_000 });
}
export const Route = createFileRoute("/_authenticated/")({
  head: () => pageHead("Painel", "Visão geral das emissões de NFS-e por cliente, lotes e certificados."),
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardQuery()),
  component: Painel,
});
function Painel() {
  const { data } = useSuspenseQuery(dashboardQuery());
  return <Dashboard dados={data}/>;
}
