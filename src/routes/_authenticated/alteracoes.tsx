import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, keepPreviousData } from "@tanstack/react-query";
import { z } from "zod";
import { History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoteSelect } from "@/components/emissor/lotes-shared";
import { getAuditoria } from "@/lib/emissor/notas.functions";
import { classeTipo, linhasAlteracao, tiposAuditoria } from "@/lib/emissor/auditoria";
import { dataHora } from "@/lib/emissor/format";
import { pageHead } from "@/lib/emissor/head";
const search = z.object({ periodo: z.string().default("30d").catch("30d"), cliente: z.string().default("todos").catch("todos"), tipo: z.string().default("todos").catch("todos"), page: z.number().default(1).catch(1) });
type Filtro = z.infer<typeof search>;
const auditoriaQuery = (f: Filtro) => queryOptions({ queryKey: ["auditoria", f], queryFn: () => getAuditoria({ data: { ...f, page: Math.max(1, Math.floor(f.page)) } }), placeholderData: keepPreviousData });
export const Route = createFileRoute("/_authenticated/alteracoes")({
  head: () => pageHead("Registro de alterações", "Tudo o que mudou no sistema, com data e hora."),
  validateSearch: search,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(auditoriaQuery(deps)),
  errorComponent: ({ error }) => <div className="empty-state" role="alert"><h3>Não foi possível carregar o registro</h3><p>{error instanceof Error ? error.message : "Tente novamente."}</p></div>,
  notFoundComponent: () => <div className="empty-state"><h3>Página não encontrada</h3></div>,
  component: Page,
});
function Page() {
  const f = Route.useSearch(); const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(auditoriaQuery(f));
  const set = (patch: Partial<Filtro>) => void navigate({ to: ".", search: prev => ({ ...prev, ...patch, page: patch.page ?? 1 }) });
  const pages = Math.max(1, Math.ceil(data.total / 50)); const page = Math.min(Math.max(1, f.page), pages);
  return <>
    <header className="page-heading"><div><h1>Registro de alterações</h1><p>Tudo o que mudou no sistema, com data e hora. Gravado automaticamente, não pode ser editado.</p></div></header>
    <div className="client-filters lote-filters">
      <div className="field"><label>Período</label><LoteSelect label="Filtrar período" value={f.periodo} options={[["30d", "Últimos 30 dias"], ["mes", "Este mês"], ["tudo", "Tudo"]]} onChange={v => set({ periodo: v })}/></div>
      <div className="field"><label>Cliente</label><LoteSelect label="Filtrar cliente" value={f.cliente} options={[["todos", "Todos os clientes"], ...data.clientes.map(c => [c.id, c.razao_social] as [string, string])]} onChange={v => set({ cliente: v })}/></div>
      <div className="field"><label>Tipo</label><LoteSelect label="Filtrar tipo" value={f.tipo} options={[["todos", "Todos os tipos"], ...Object.entries(tiposAuditoria)]} onChange={v => set({ tipo: v })}/></div>
    </div>
    <section className="client-table"><div className="table-scroll"><table>
      <thead><tr>{["Data e hora", "Tipo", "Cliente", "O que mudou"].map(t => <th key={t}>{t}</th>)}</tr></thead>
      <tbody>{data.eventos.map(e => { const linhas = linhasAlteracao(e.acao, e.alteracoes); return <tr key={e.id}>
        <td>{dataHora(e.quando)}</td><td><span className={`status-pill ${classeTipo[e.tabela] ?? "status-info"}`}>{tiposAuditoria[e.tabela] ?? e.tabela}</span></td><td>{e.cliente_nome}</td>
        <td><strong>{e.descricao ?? "—"}</strong>{linhas.length > 0 && <ul className="audit-changes">{linhas.map(l => <li key={l}>{l}</li>)}</ul>}</td>
      </tr>; })}</tbody>
    </table></div>
    {!data.total && <div className="empty-state"><History/><h3>Nenhuma alteração no período</h3></div>}</section>
    {data.total > 50 && <div className="table-pagination"><span>{(page - 1) * 50 + 1}–{Math.min(page * 50, data.total)} de {data.total}</span><Button variant="outline" disabled={page <= 1} onClick={() => set({ page: page - 1 })}>Anterior</Button><Button variant="outline" disabled={page >= pages} onClick={() => set({ page: page + 1 })}>Próxima</Button></div>}
  </>;
}
