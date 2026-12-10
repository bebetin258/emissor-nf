import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, keepPreviousData } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { z } from "zod";
import { Copy, Download, ExternalLink, FileCheck2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoteSelect, NotaStatus } from "@/components/emissor/lotes-shared";
import { getNotas, assinarArquivoNota } from "@/lib/emissor/notas.functions";
import { chaveCurta, consultaPublica } from "@/lib/emissor/notas";
import { competencia, dataHora, documento, moeda } from "@/lib/emissor/format";
import { pageHead } from "@/lib/emissor/head";
const search = z.object({
  cliente: z.string().default("todos").catch("todos"), competencia: z.string().default("todas").catch("todas"),
  ambiente: z.string().default("producao").catch("producao"), situacao: z.string().default("emitida").catch("emitida"),
  q: z.string().default("").catch(""), page: z.number().default(1).catch(1),
});
type Filtro = z.infer<typeof search>;
const notasQuery = (f: Filtro) => queryOptions({ queryKey: ["notas", f], queryFn: () => getNotas({ data: { ...f, page: Math.max(1, Math.floor(f.page)) } }), placeholderData: keepPreviousData });
export const Route = createFileRoute("/_authenticated/notas")({
  head: () => pageHead("Notas emitidas", "Todas as NFS-e emitidas pelo sistema, com PDF, XML e consulta na Sefin."),
  validateSearch: search,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(notasQuery(deps)),
  errorComponent: ({ error }) => <div className="empty-state" role="alert"><h3>Não foi possível carregar as notas</h3><p>{error instanceof Error ? error.message : "Tente novamente."}</p></div>,
  notFoundComponent: () => <div className="empty-state"><h3>Página não encontrada</h3></div>,
  component: Page,
});
function Page() {
  const f = Route.useSearch(); const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(notasQuery(f));
  const assinar = useServerFn(assinarArquivoNota); const buscarTodas = useServerFn(getNotas);
  const [busca, setBusca] = useState(f.q); const [erro, setErro] = useState(""); const [exportando, setExportando] = useState(false); const [copiada, setCopiada] = useState("");
  const set = (patch: Partial<Filtro>) => void navigate({ to: ".", search: prev => ({ ...prev, ...patch, page: patch.page ?? 1 }) });
  const pages = Math.max(1, Math.ceil(data.total / 50)); const page = Math.min(Math.max(1, f.page), pages);
  async function abrir(id: string, tipo: "pdf" | "xml") {
    setErro(""); const w = window.open("", "_blank");
    try { const { url } = await assinar({ data: { id, tipo } }); if (w) w.location.href = url; else window.location.href = url; }
    catch (e) { w?.close(); setErro(e instanceof Error ? e.message : "Não foi possível abrir o arquivo."); }
  }
  async function copiar(chave: string) { try { await navigator.clipboard.writeText(chave); setCopiada(chave); } catch { setErro("Não foi possível copiar a chave."); } }
  async function exportar() {
    setExportando(true); setErro("");
    try {
      const r = await buscarTodas({ data: { ...f, page: 1, todas: true } }); const XLSX = await import("xlsx");
      const ws = XLSX.utils.json_to_sheet(r.notas.map(n => ({ "Nº NFS-e": n.numero_nfse ?? "", Emissão: n.processado_em ? dataHora(n.processado_em) : "", Competência: n.competencia ? competencia(n.competencia) : "", Cliente: n.cliente_nome, Tomador: n.tomador_nome ?? "", "CPF/CNPJ": documento(n.tomador_documento ?? ""), Valor: n.valor ?? 0, Situação: n.status === "emitida" ? "Emitida" : "Rejeitada", Ambiente: n.ambiente === "producao" ? "Produção" : "Homologação", "Chave de acesso": n.chave_acesso ?? "" })));
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Notas"); XLSX.writeFile(wb, `notas-emitidas-${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch { setErro("Não foi possível exportar as notas."); } finally { setExportando(false); }
  }
  return <>
    <header className="page-heading"><div><h1>Notas emitidas</h1><p>Todas as NFS-e emitidas pelo sistema, com PDF, XML e consulta na Sefin.</p></div><Button variant="outline" onClick={exportar} disabled={exportando || !data.total}><Download/>{exportando ? "Exportando…" : "Exportar (.xlsx)"}</Button></header>
    <div className="client-filters lote-filters">
      <div className="field"><label>Cliente</label><LoteSelect label="Filtrar cliente" value={f.cliente} options={[["todos", "Todos os clientes"], ...data.clientes.map(c => [c.id, c.razao_social] as [string, string])]} onChange={v => set({ cliente: v })}/></div>
      <div className="field"><label>Competência</label><LoteSelect label="Filtrar competência" value={f.competencia} options={[["todas", "Todas"], ...data.competencias.map(c => [c, competencia(c)] as [string, string])]} onChange={v => set({ competencia: v })}/></div>
      <div className="field"><label>Ambiente</label><LoteSelect label="Filtrar ambiente" value={f.ambiente} options={[["producao", "Produção"], ["homologacao", "Homologação"], ["todos", "Todos"]]} onChange={v => set({ ambiente: v })}/></div>
      <div className="field"><label>Situação</label><LoteSelect label="Filtrar situação" value={f.situacao} options={[["emitida", "Emitida"], ["rejeitada", "Rejeitada"], ["todas", "Todas"]]} onChange={v => set({ situacao: v })}/></div>
      <form className="field" onSubmit={e => { e.preventDefault(); set({ q: busca.trim() }); }}><label htmlFor="busca-notas">Tomador</label><Input id="busca-notas" type="search" placeholder="Nome, CPF/CNPJ ou chave de acesso" value={busca} onChange={e => setBusca(e.target.value)} onBlur={() => busca.trim() !== f.q && set({ q: busca.trim() })} maxLength={100}/></form>
    </div>
    {erro && <p role="alert" className="text-danger-foreground">{erro}</p>}
    {copiada && <p role="status" className="sr-only">Chave copiada</p>}
    <section className="client-table"><div className="table-scroll"><table>
      <thead><tr>{["Nº NFS-e", "Emissão", "Competência", "Cliente", "Tomador", "Valor", "Situação", "Chave de acesso", "Arquivos"].map(t => <th key={t}>{t}</th>)}</tr></thead>
      <tbody>{data.notas.map(n => <tr key={n.id}>
        <td><strong>{n.numero_nfse ?? "—"}</strong></td><td>{n.processado_em ? dataHora(n.processado_em) : "—"}</td><td>{n.competencia ? competencia(n.competencia) : "—"}</td><td>{n.cliente_nome}</td>
        <td className="client-name"><strong>{n.tomador_nome || "—"}</strong><small>{documento(n.tomador_documento ?? "") || "—"}</small></td>
        <td className="amount">{moeda(n.valor ?? 0)}</td><td><NotaStatus status={n.status}/></td>
        <td><span className="key-cell" title={n.chave_acesso ?? undefined}>{chaveCurta(n.chave_acesso)}{n.chave_acesso && <Button variant="ghost" size="icon" aria-label={copiada === n.chave_acesso ? "Chave copiada" : "Copiar chave de acesso"} onClick={() => void copiar(n.chave_acesso ?? "")}><Copy/></Button>}</span></td>
        <td><span className="file-links">
          <Button variant="link" disabled={!n.pdf_path} onClick={() => void abrir(n.id, "pdf")}>PDF</Button>
          <Button variant="link" disabled={!n.xml_path} onClick={() => void abrir(n.id, "xml")}>XML</Button>
          <Button variant="link" asChild><a href={consultaPublica(n.ambiente)} target="_blank" rel="noopener noreferrer">Consultar<ExternalLink/></a></Button>
        </span></td>
      </tr>)}</tbody>
      {data.total > 0 && <tfoot><tr className="table-total"><td colSpan={5}>{data.total} {data.total === 1 ? "nota" : "notas"}</td><td className="amount">{moeda(data.soma)}</td><td colSpan={3}/></tr></tfoot>}
    </table></div>
    {!data.total && <div className="empty-state"><FileCheck2/><h3>Nenhuma nota encontrada</h3><p>Ajuste os filtros para ver outras notas.</p></div>}</section>
    {data.total > 50 && <div className="table-pagination"><span>{(page - 1) * 50 + 1}–{Math.min(page * 50, data.total)} de {data.total}</span><Button variant="outline" disabled={page <= 1} onClick={() => set({ page: page - 1 })}>Anterior</Button><Button variant="outline" disabled={page >= pages} onClick={() => set({ page: page + 1 })}>Próxima</Button></div>}
  </>;
}
