import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { LoaderCircle, FileCheck2 } from "lucide-react";
import { getAmostraProducao, criarLote, validarLote } from "@/lib/emissor/lotes.functions";
import { lerLinhasLote } from "@/lib/emissor/lotes-planilha";
import { resumoLinhas, type Lote, type LinhaPlanilha } from "@/lib/emissor/lotes";
import type { TributacaoLote } from "@/lib/emissor/tributacao";
type ProductionPayload = { cliente_id: string; layout_revisao: string; ambiente: "producao"; amostra: false; tributacao: TributacaoLote; competencia_tela: string; arquivo_nome: string; linhas: LinhaPlanilha[]; origem_amostra: string; arquivo_path: string };
export function LoteAmostra({ lote }: { lote: Lote }) {
  const [prepared, setPrepared] = useState<{ payload: ProductionPayload; quantidade: number } | null>(null); const [error, setError] = useState(""); const [busy, setBusy] = useState(false); const [reload, setReload] = useState(0);
  const getConfig = useServerFn(getAmostraProducao); const validate = useServerFn(validarLote); const create = useServerFn(criarLote);
  const navigate = useNavigate(); const cache = useQueryClient();
  useEffect(() => {
    let canceled = false;
    async function load() {
      setPrepared(null); setError("");
      try {
        const c = await getConfig({ data: { id: lote.id } });
        const response = await fetch(c.url, { signal: AbortSignal.timeout(60_000) });
        if (!response.ok) throw new Error("Não foi possível reler a planilha original.");
        const rows = await lerLinhasLote(await response.arrayBuffer(), c.layout);
        const payload: ProductionPayload = { cliente_id: lote.cliente_id, layout_revisao: c.revisao, ambiente: "producao", amostra: false, tributacao: c.tributacao, competencia_tela: lote.competencia ?? "", arquivo_nome: lote.arquivo_nome, linhas: rows, origem_amostra: lote.id, arquivo_path: lote.arquivo_path };
        const result = await validate({ data: payload });
        if (!canceled) setPrepared({ payload, quantidade: resumoLinhas(result.linhas, false).validas });
      } catch (e) { if (!canceled) setError(e instanceof Error ? e.message : "Não foi possível preparar a produção."); }
    }
    void load(); return () => { canceled = true; };
  }, [lote.id, lote.cliente_id, lote.competencia, lote.arquivo_nome, lote.arquivo_path, reload, getConfig, validate]);
  async function continuar() {
    if (!prepared || busy) return; setBusy(true); setError("");
    try { const r = await create({ data: prepared.payload }); await cache.invalidateQueries({ queryKey: ["lotes"] }); await navigate({ to: "/lotes/$id", params: { id: r.id } }); }
    catch (e) { setError(e instanceof Error ? e.message : "Não foi possível criar o lote de produção."); } finally { setBusy(false); }
  }
  return <section className="lote-sample-result"><div className="notice notice-success"><FileCheck2/><span>Amostra aprovada em homologação</span></div>
    {error ? <div className="notice notice-warning" role="alert"><span>{error}</span><Button variant="outline" type="button" disabled={busy} onClick={() => setReload(v => v + 1)}>Tentar novamente</Button></div> : !prepared ? <p className="lote-working"><LoaderCircle className="animate-spin"/>Relendo a planilha para produção…</p> : null}
    {prepared && <Button type="button" disabled={busy || prepared.quantidade === 0} onClick={() => void continuar()}>{busy && <LoaderCircle className="animate-spin"/>}Emitir as {prepared.quantidade} notas em produção</Button>}
    {prepared?.quantidade === 0 && <p className="section-note">Nenhuma nota nova pronta para produção.</p>}
  </section>;
}