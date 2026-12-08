import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/emissor/dashboard";
import { pageHead } from "@/lib/emissor/head";
export const Route = createFileRoute("/_authenticated/")({ head: () => pageHead("Painel", "Visão geral das emissões de NFS-e por cliente, lotes e certificados."), component: Dashboard });
