import { createFileRoute } from "@tanstack/react-router";
import { ConstructionPage } from "@/components/emissor/app-shell";
import { pageHead } from "@/lib/emissor/head";
export const Route = createFileRoute("/_authenticated/lotes/")({ head: () => pageHead("Lotes", "Lotes da empresa no Emissor NFS-e Nacional."), component: Page });
function Page() { return <ConstructionPage title="Lotes"/>; }
