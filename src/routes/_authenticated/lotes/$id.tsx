import { createFileRoute } from "@tanstack/react-router";
import { ConstructionPage } from "@/components/emissor/app-shell";
import { pageHead } from "@/lib/emissor/head";
export const Route = createFileRoute("/_authenticated/lotes/$id")({ head: () => pageHead("Detalhes do lote", "Detalhes do lote da empresa no Emissor NFS-e Nacional."), component: Page });
function Page() { return <ConstructionPage title="Detalhes do lote"/>; }
