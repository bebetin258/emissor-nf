import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { LayoutPage } from "@/components/emissor/layout-editor";
import { getLayouts } from "@/lib/emissor/layouts.functions";
import { getMunicipios } from "@/lib/emissor/municipios.functions";
import { pageHead } from "@/lib/emissor/head";
const layoutsQuery = () => queryOptions({ queryKey: ["layouts-editor"], queryFn: () => getLayouts(), staleTime: 0 });
const municipiosQuery = () => queryOptions({ queryKey: ["municipios"], queryFn: () => getMunicipios(), staleTime: 86_400_000 });
export const Route = createFileRoute("/_authenticated/layouts")({
  head: () => pageHead("Layout da planilha", "Mapeamento de planilhas por cliente e prévia da NFS-e com a origem de cada informação."),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(layoutsQuery()), context.queryClient.ensureQueryData(municipiosQuery())]), component: Page,
});
function Page() { const { data } = useSuspenseQuery(layoutsQuery()); const { data: municipios } = useSuspenseQuery(municipiosQuery()); return <LayoutPage {...data} municipios={municipios}/>; }
