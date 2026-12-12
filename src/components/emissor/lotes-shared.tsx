import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { enderecoNota, nomesStatusNota, type LinhaValidada, type Nota } from "@/lib/emissor/lotes";
import { documento, moeda, competencia } from "@/lib/emissor/format";
export function LoteSelect({ label, value, options, onChange, disabled = false }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void; disabled?: boolean }) {
  return <Select value={value} onValueChange={onChange} disabled={disabled}><SelectTrigger aria-label={label}><SelectValue placeholder="Selecione…"/></SelectTrigger><SelectContent>{options.map(([v, title]) => <SelectItem key={v} value={v}>{title}</SelectItem>)}</SelectContent></Select>;
}
export function LoteSteps({ step }: { step: number }) {
  return <ol className="lote-steps" aria-label="Etapas do lote">{["Arquivo", "Prévia", "Emissão", "Resultado"].map((s, i) => <li key={s} className={step === i + 1 ? "step-current" : step > i + 1 ? "step-done" : ""} aria-current={step === i + 1 ? "step" : undefined}><span>{i + 1}</span><strong>{s}</strong></li>)}</ol>;
}
export function NotaStatus({ status }: { status: string }) { return <span className={`status-pill ${status === "emitida" ? "status-success" : status === "rejeitada" ? "status-danger" : status === "pendencia" || status === "incerta" ? "status-warning" : "status-info"}`}>{nomesStatusNota[status] ?? status}</span>; }
type TableNota = Pick<Nota, "linha_planilha" | "tomador_documento" | "tomador_nome" | "valor" | "competencia" | "status" | "mensagem"> & { dados?: Nota["dados"] } & { id?: string; id_externo: string; numero_nfse?: string | null };
export function NotasLoteTabela({ notas, endereco = false }: { notas: (TableNota | LinhaValidada)[]; endereco?: boolean }) {
  const [page, setPage] = useState(0); const current = Math.min(page, Math.max(0, Math.ceil(notas.length / 50) - 1));
  return <><div className="table-scroll lote-notas-table"><table><thead><tr>{["Linha", "Tomador", ...(endereco ? ["Endereço"] : []), "Competência", "Valor", "Status", "Nº NFS-e / Motivo"].map(c => <th key={c}>{c}</th>)}</tr></thead><tbody>{notas.slice(current * 50, (current + 1) * 50).map((n, i) => <tr key={`${n.id_externo}-${n.linha_planilha}-${i}`}><td>{n.linha_planilha ?? "—"}</td><td className="client-name"><strong>{n.tomador_nome || "—"}</strong><small>{documento(n.tomador_documento ?? "") || "—"}</small></td>{endereco && <td>{enderecoNota(n.dados)}</td>}<td>{n.competencia ? competencia(n.competencia) : "—"}</td><td className="amount">{n.valor !== null ? moeda(n.valor) : "—"}</td><td><NotaStatus status={n.status}/></td><td className={`note-message ${n.status === "pendencia" ? "text-warning-foreground" : ""}`}>{"numero_nfse" in n && n.numero_nfse ? n.numero_nfse : n.mensagem || "—"}</td></tr>)}</tbody></table></div>
    {!notas.length && <div className="empty-state"><h3>Nenhuma nota nesta situação</h3></div>}
    {notas.length > 50 && <div className="table-pagination"><span>{current * 50 + 1}–{Math.min((current + 1) * 50, notas.length)} de {notas.length}</span><Button type="button" variant="outline" size="icon" aria-label="Página anterior" disabled={current === 0} onClick={() => setPage(current - 1)}><ChevronLeft/></Button><Button type="button" variant="outline" size="icon" aria-label="Próxima página" disabled={(current + 1) * 50 >= notas.length} onClick={() => setPage(current + 1)}><ChevronRight/></Button></div>}
  </>;
}
export function LoteMetric({ title, value, detail }: { title: string; value: number; detail?: string }) { return <article className="metric-card"><div className="metric-top">{title}</div><strong>{value}</strong>{detail && <p>{detail}</p>}</article>; }