import { createFileRoute } from "@tanstack/react-router";
import { ConstructionPage } from "@/components/emissor/app-shell";
import { pageHead } from "@/lib/emissor/head";
export const Route = createFileRoute("/_authenticated/layouts")({ head: () => pageHead("Layouts de planilha", "Layouts de planilha da empresa no Emissor NFS-e Nacional."), component: Page });
function Page() { return <ConstructionPage title="Layouts de planilha"/>; }
