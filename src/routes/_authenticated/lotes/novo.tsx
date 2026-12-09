import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { LoteNovo } from "@/components/emissor/lote-novo";
import { novoLoteQuery } from "@/lib/emissor/lotes.queries";
import { pageHead } from "@/lib/emissor/head";
export const Route = createFileRoute("/_authenticated/lotes/novo")({ head: () => pageHead("Novo lote", "Validação da planilha por layout, conferência de pendências e preparação de lotes de NFS-e."), loader: ({ context }) => context.queryClient.ensureQueryData(novoLoteQuery()), component: Page });
function Page() { const { data } = useSuspenseQuery(novoLoteQuery()); return <LoteNovo dados={data}/>; }
