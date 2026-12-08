import { createFileRoute } from "@tanstack/react-router";
import { ClienteForm } from "@/components/emissor/cliente-form";
import { pageHead } from "@/lib/emissor/head";
export const Route = createFileRoute("/_authenticated/clientes/novo")({ head: () => pageHead("Novo cliente", "Cadastro do prestador, tributação, descrição do serviço e numeração da DPS no Emissor NFS-e."), component: Page });
function Page() { return <ClienteForm/>; }
