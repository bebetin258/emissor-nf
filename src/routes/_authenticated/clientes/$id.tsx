import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ClienteForm } from "@/components/emissor/cliente-form";
import { clienteQuery } from "@/lib/emissor/clientes.queries";
import { pageHead } from "@/lib/emissor/head";
export const Route = createFileRoute("/_authenticated/clientes/$id")({
  head: () => pageHead("Cadastro do cliente", "Dados fiscais do prestador, certificado A1 e requisitos de liberação para produção no Emissor NFS-e."),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(clienteQuery(params.id)),
  component: Page,
});
function Page() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(clienteQuery(id));
  return <ClienteForm key={id} dados={data}/>;
}
