import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Circle, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { podeLiberar, type Cliente, type Certificado, type LoteTeste } from "@/lib/emissor/clientes";
import { dataHora } from "@/lib/emissor/format";
import { setProducao } from "@/lib/emissor/clientes.functions";

export function ClienteProducao({ cliente, certificado, teste, dirty, refresh }: { cliente: Cliente; certificado: Certificado | null; teste: LoteTeste | null; dirty: boolean; refresh: () => Promise<void> }) {
  const [conferidos, setConferidos] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const change = useServerFn(setProducao);
  const producao = cliente.status_emissao === "producao";
  const certOk = Boolean(certificado?.ativo && certificado.situacao && certificado.situacao !== "vencido");
  const testeOk = Boolean(teste?.ambiente === "homologacao" && teste.status === "concluido" && teste.emitidas > 0);
  async function update(toProduction: boolean) {
    if (busy || dirty || (toProduction && !podeLiberar(certificado, teste, conferidos))) return;
    setError(""); setBusy(true);
    try {
      await change({ data: toProduction ? { id: cliente.id, producao: true, pdfsConferidos: true } : { id: cliente.id, producao: false } });
      await refresh(); setConferidos(false);
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível alterar a liberação."); }
    finally { setBusy(false); }
  }
  return <section className="client-section" aria-labelledby="producao-heading"><div className="client-section-title"><Rocket/><h2 id="producao-heading">Liberação para produção</h2></div>
    <span className={`status-pill ${producao ? "status-success" : "status-info"}`}>{producao ? `Liberado para produção${cliente.liberado_em ? ` em ${dataHora(cliente.liberado_em)}` : ""}` : "Em homologação"}</span>
    {producao ? <><div className="notice notice-success"><CheckCircle2/><span>Os próximos lotes deste cliente vão direto para produção</span></div><Button variant="outline" disabled={busy || dirty} onClick={() => update(false)}>{busy ? "Atualizando…" : "Voltar para homologação"}</Button></> : <>
      <ul className="production-checklist"><li>{certOk ? <CheckCircle2 className="check-ok"/> : <Circle/>}<span>Certificado validado</span></li><li>{testeOk ? <CheckCircle2 className="check-ok"/> : <Circle/>}<span>Lote de teste concluído em homologação{testeOk && <small>{teste?.concluido_em ? dataHora(teste.concluido_em) : "Data não informada"} · {teste?.emitidas} notas emitidas</small>}</span></li></ul>
      <label className="manual-check" htmlFor="pdfs-conferidos"><Checkbox id="pdfs-conferidos" checked={conferidos} onCheckedChange={v => setConferidos(v === true)} disabled={busy}/>PDFs de teste conferidos com o cliente ou o contador</label>
      <Button className="button-success" disabled={busy || dirty || !podeLiberar(certificado, teste, conferidos)} onClick={() => update(true)}><Rocket/>{busy ? "Liberando…" : "Liberar para produção"}</Button>
    </>}
    {dirty && <p className="section-note">Salve as alterações do cadastro antes de mudar a liberação.</p>}
    {error && <div className="notice notice-danger" role="alert">{error}</div>}
  </section>;
}