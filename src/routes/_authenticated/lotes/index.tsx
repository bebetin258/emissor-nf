import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { LotesLista } from "@/components/emissor/lotes-lista";
import { lotesQuery } from "@/lib/emissor/lotes.queries";
import { pageHead } from "@/lib/emissor/head";
export const Route = createFileRoute("/_authenticated/lotes/")({ head: () => pageHead("Lotes", "Planilhas enviadas por cliente, aprovações e resultados de emissão de NFS-e."), loader: ({ context }) => context.queryClient.ensureQueryData(lotesQuery()), component: Page });
function Page() { const { data } = useSuspenseQuery(lotesQuery()); return <LotesLista {...data}/>; }
