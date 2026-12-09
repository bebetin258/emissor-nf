import { queryOptions } from "@tanstack/react-query";
import { getLotes, getLote, getNovoLote } from "./lotes.functions";
export const lotesQuery = () => queryOptions({ queryKey: ["lotes"], queryFn: () => getLotes(), staleTime: 0 });
export const novoLoteQuery = () => queryOptions({ queryKey: ["novo-lote"], queryFn: () => getNovoLote(), staleTime: 0 });
export const loteQuery = (id: string) => queryOptions({ queryKey: ["lote", id], queryFn: () => getLote({ data: { id } }), staleTime: 0,
  refetchInterval: query => ["na_fila", "emitindo", "validando", "aguardando_aprovacao"].includes(query.state.data?.lote.status ?? "") ? 5000 : false,
});