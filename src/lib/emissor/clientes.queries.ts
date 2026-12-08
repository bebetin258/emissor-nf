import { queryOptions } from "@tanstack/react-query";
import { getCliente, getClientes } from "./clientes.functions";
export const clientesQuery = () => queryOptions({ queryKey: ["clientes"], queryFn: () => getClientes(), staleTime: 30_000 });
export const clienteQuery = (id: string) => queryOptions({ queryKey: ["cliente", id], queryFn: () => getCliente({ data: { id } }), staleTime: 0 });