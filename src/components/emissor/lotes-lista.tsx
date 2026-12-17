import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Plus, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoteSelect } from "./lotes-shared";
import { ambienteNome, competencia, dataHora, moeda, statusLote } from "@/lib/emissor/format";
import { LoteExcluir } from "./lote-excluir";
import type { LoteCliente } from "@/lib/emissor/lotes";
export function LotesLista({ lotes, clientes, excluido = false }: { lotes: LoteCliente[]; clientes: { id: string; razao_social: string }[]; excluido?: boolean }) {
  const [cliente, setCliente] = useState("todos"); const [status, setStatus] = useState("todos"); const [page, setPage] = useState(0);
  const [removido, setRemovido] = useState(false);
  const filtered = lotes.filter(l => (cliente === "todos" || l.cliente_id === cliente) && (status === "todos" || l.status === status));
  const current = Math.min(page, Math.max(0, Math.ceil(filtered.length / 25) - 1));
  return <><header className="page-heading"><div><h1>Lotes</h1><p>Planilhas enviadas, aprovações e resultados de emissão.</p></div><Button asChild><Link to="/lotes/novo"><Plus/>Novo lote</Link></Button></header>
    {(removido || excluido) && <div role="status" className="notice notice-success">Lote excluído.</div>}
    <div className="client-filters lote-filters"><div className="field"><label>Cliente</label><LoteSelect label="Filtrar cliente" value={cliente} options={[["todos", "Todos os clientes"], ...clientes.map(c => [c.id, c.razao_social] as [string, string])]} onChange={v => { setCliente(v); setPage(0); }}/></div><div className="field"><label>Status</label><LoteSelect label="Filtrar status" value={status} options={[["todos", "Todos os status"], ...Object.entries(statusLote)]} onChange={v => { setStatus(v); setPage(0); }}/></div></div>
    <section className="client-table"><div className="table-scroll"><table><thead><tr>{["Cliente", "Competência", "Ambiente", "Linhas", "Válidas", "Pendências", "Emitidas", "Rejeitadas", "Valor", "Status", "Enviado em", ""].map(t => <th key={t}>{t}</th>)}</tr></thead><tbody>{filtered.slice(current * 25, (current + 1) * 25).map(l => <tr key={l.id}><td className="client-name"><Link className="row-link" to="/lotes/$id" params={{ id: l.id }}>{l.clientes?.razao_social ?? "Cliente indisponível"}</Link></td><td>{l.competencia ? competencia(l.competencia) : "—"}</td><td><span className={`status-pill ${l.ambiente === "producao" ? "status-success" : "status-info"}`}>{l.amostra ? "Homologação · amostra" : ambienteNome(l.ambiente)}</span></td><td>{l.total_linhas ?? "—"}</td><td>{l.validas ?? "—"}</td><td>{l.pendencias ?? "—"}</td><td>{l.emitidas}</td><td>{l.rejeitadas}</td><td className="amount">{moeda(l.valor_total ?? 0)}</td><td><span className={`status-pill ${l.status === "concluido" ? "status-success" : l.status === "erro" ? "status-danger" : "status-info"}`}>{statusLote[l.status] ?? l.status}</span></td><td>{dataHora(l.criado_em)}</td><td><LoteExcluir lote={l} cliente={l.clientes?.razao_social ?? "Cliente indisponível"} icone onSuccess={() => setRemovido(true)}/></td></tr>)}</tbody></table></div>
    {!filtered.length && <div className="empty-state"><Layers/><h3>Nenhum lote encontrado</h3></div>}</section>
    {filtered.length > 25 && <div className="table-pagination"><span>{current * 25 + 1}–{Math.min((current + 1) * 25, filtered.length)} de {filtered.length}</span><Button variant="outline" disabled={current === 0} onClick={() => setPage(current - 1)}>Anterior</Button><Button variant="outline" disabled={(current + 1) * 25 >= filtered.length} onClick={() => setPage(current + 1)}>Próxima</Button></div>}
  </>;
}