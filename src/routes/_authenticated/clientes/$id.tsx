import { createFileRoute } from "@tanstack/react-router";
import { ConstructionPage } from "@/components/emissor/app-shell";
import { pageHead } from "@/lib/emissor/head";
export const Route = createFileRoute("/_authenticated/clientes/$id")({ head: () => pageHead("Cadastro do cliente", "Cadastro do cliente da empresa no Emissor NFS-e Nacional."), component: Page });
function Page() { return <ConstructionPage title="Cadastro do cliente"/>; }
