import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { LoteDetalhe } from "@/components/emissor/lote-detalhe";
import { loteQuery } from "@/lib/emissor/lotes.queries";
import { pageHead } from "@/lib/emissor/head";
export const Route = createFileRoute("/_authenticated/lotes/$id")({ head: () => pageHead("Detalhes do lote", "Conferência e aprovação do lote, acompanhamento da emissão em tempo real e arquivos de resultado."), loader: ({ context, params }) => context.queryClient.ensureQueryData(loteQuery(params.id)), component: Page });
function Page() { const { id } = Route.useParams(); const { data } = useSuspenseQuery(loteQuery(id)); return <LoteDetalhe key={id} dados={data}/>; }
