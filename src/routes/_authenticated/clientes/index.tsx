import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ClientesLista } from "@/components/emissor/clientes-lista";
import { pageHead } from "@/lib/emissor/head";
import { clientesQuery } from "@/lib/emissor/clientes.queries";
import { getMunicipios } from "@/lib/emissor/municipios.functions";
const municipiosQuery = () => queryOptions({ queryKey: ["municipios"], queryFn: () => getMunicipios(), staleTime: 86_400_000 });
export const Route = createFileRoute("/_authenticated/clientes/")({
  head: () => pageHead("Clientes", "Empresas cadastradas, certificados digitais, tributação e liberação de NFS-e para produção."),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(clientesQuery()), context.queryClient.ensureQueryData(municipiosQuery())]),
  component: Page,
});
function Page() {
  const { data } = useSuspenseQuery(clientesQuery());
  const { data: municipios } = useSuspenseQuery(municipiosQuery());
  return <ClientesLista dados={data} municipios={municipios}/>;
}
