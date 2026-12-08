import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FileSpreadsheet, Upload, Save, AlertCircle, LoaderCircle } from "lucide-react";
import type { WorkBook } from "xlsx";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { campos, layoutInicial, layoutSchema, mapearColunas, type Campo, type LayoutForm, type Layout, type Prestador } from "@/lib/emissor/layouts";
import { lerPlanilha, exemploDaAba } from "@/lib/emissor/planilha";
import { saveLayout } from "@/lib/emissor/layouts.functions";
import { LayoutPreview } from "./layout-preview";
export function LayoutSelect({ label, value, options, onChange, disabled = false }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void; disabled?: boolean }) {
  return <Select value={value} onValueChange={onChange} disabled={disabled}><SelectTrigger aria-label={label}><SelectValue placeholder="Selecione…"/></SelectTrigger><SelectContent>{options.map(([v, name]) => <SelectItem key={v} value={v}>{name}</SelectItem>)}</SelectContent></Select>;
}
export function LayoutEditor({ cliente, saved, municipio }: { cliente: Prestador; saved: Layout | undefined; municipio: string }) {
  const [form, setForm] = useState(() => layoutInicial(cliente.id, saved));
  const [book, setBook] = useState<WorkBook | null>(null);
  const [arquivo, setArquivo] = useState("");
  const [exemplo, setExemplo] = useState<Record<string, string>>({});
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false); const [success, setSuccess] = useState(false);
  const [referencia, setReferencia] = useState({ mes: 12, ano: 2026 });
  const input = useRef<HTMLInputElement>(null); const request = useRef(0);
  const queryClient = useQueryClient();
  useEffect(() => { const date = new Date(); setReferencia({ mes: date.getMonth() + 1, ano: date.getFullYear() }); return () => { request.current++; }; }, []);
  const validation = layoutSchema.safeParse(form);
  function change(update: Partial<LayoutForm>) { setForm(v => ({ ...v, ...update })); setSuccess(false); }
  function rules(update: Partial<LayoutForm["regras"]>) { change({ regras: { ...form.regras, ...update } }); }
  async function sample(workbook: WorkBook, aba: string, linha: number) {
    const seq = ++request.current; setBusy(true); setError("");
    try {
      const result = await exemploDaAba(workbook, aba, linha);
      if (seq !== request.current) return;
      setExemplo(result.exemplo); setForm(f => mapearColunas({ ...f, aba, linha_cabecalho: linha }, result.colunas)); setSuccess(false);
      if (!result.colunas.length) setError("Não há colunas nessa linha. Confira a aba e a linha do cabeçalho.");
    } catch { if (seq === request.current) setError("Não foi possível ler essa aba. Confira a linha do cabeçalho."); }
    finally { if (seq === request.current) setBusy(false); }
  }
  async function upload(file: File) {
    if (!/\.(xlsx|xls|csv)$/i.test(file.name)) { setError("Escolha uma planilha .xlsx, .xls ou .csv."); return; }
    setBusy(true); setError("");
    try {
      const workbook = await lerPlanilha(await file.arrayBuffer());
      const aba = form.aba && workbook.SheetNames.includes(form.aba) ? form.aba : workbook.SheetNames[0];
      if (!aba) throw new Error("Sem abas");
      setBook(workbook); setArquivo(file.name); await sample(workbook, aba, form.linha_cabecalho);
    } catch { setBusy(false); setError("Não foi possível abrir a planilha. Confira o arquivo e tente novamente."); }
  }
  const mutation = useMutation({ mutationFn: (value: LayoutForm) => saveLayout({ data: value }), onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["layouts-editor"] }); await queryClient.invalidateQueries({ queryKey: ["clientes"] }); setSuccess(true); setError(""); }, onError: (e: Error) => setError(e.message) });
  const columns = form.regras.colunas.map(c => [c, c] as [string, string]);
  function radios(label: string, value: string, options: [string, string][], onChange: (v: string) => void) {
    return <RadioGroup aria-label={label} value={value} onValueChange={onChange}>{options.map(([v, name]) => <label className="layout-choice" key={v}><RadioGroupItem value={v}/><span>{name}</span></label>)}</RadioGroup>;
  }
  return <form className="layout-editor" onSubmit={e => { e.preventDefault(); if (validation.success && !busy) mutation.mutate(validation.data); }}>
    <fieldset disabled={mutation.isPending}><div className="layout-upload" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const file = e.dataTransfer.files[0]; if (file && !busy && !mutation.isPending) void upload(file); }}>
      <FileSpreadsheet/><div><strong>{arquivo || "Planilha de exemplo"}</strong><p>.xlsx, .xls ou .csv · leitura somente no navegador</p></div><Button type="button" variant="outline" disabled={busy} onClick={() => input.current?.click()}>{busy ? <LoaderCircle className="animate-spin"/> : <Upload/>}{arquivo ? "Trocar planilha" : "Enviar planilha"}</Button>
      <input ref={input} type="file" accept=".xlsx,.xls,.csv" hidden onChange={e => { const file = e.target.files?.[0]; if (file) void upload(file); e.target.value = ""; }}/>
    </div>
    <div className="layout-file-settings"><div className="field"><label>Aba</label><LayoutSelect label="Aba" value={form.aba ?? ""} options={book ? book.SheetNames.map(s => [s, s]) : form.aba ? [[form.aba, form.aba]] : []} disabled={!book || busy} onChange={v => { if (book) void sample(book, v, form.linha_cabecalho); }}/></div>
      <div className="field"><label htmlFor="header-line">Linha do cabeçalho</label><Input id="header-line" type="number" min={1} max={1048576} value={form.linha_cabecalho} disabled={busy} onChange={e => { const n = Number(e.target.value); if (Number.isInteger(n) && n >= 1 && n <= 1048576) { if (book && form.aba) void sample(book, form.aba, n); else change({ linha_cabecalho: n }); } }}/></div><span>{form.regras.colunas.length} colunas encontradas</span></div>
    {!book && <div className="notice notice-info"><AlertCircle/><span>Envie uma planilha de exemplo para ver a prévia</span></div>}
    {error && <div className="notice notice-danger" role="alert"><AlertCircle/><span>{error}</span></div>}
    {success && <div className="notice notice-success" role="status">Layout salvo.</div>}
    <div className="layout-columns"><div className="layout-questions"><section className="layout-section"><h2>1. O que tem em cada coluna?</h2><p>Para cada coluna da planilha, escolha a informação da nota que ela contém. Coluna que não entra na nota fica como 'Não usar'.</p>
      {columns.length ? <div className="mapping-table"><table><thead><tr><th>Coluna da planilha</th><th>Exemplo</th><th>Na nota, isto é…</th></tr></thead><tbody>{columns.map(([c]) => <tr key={c}><td>{c}</td><td>{exemplo[c] || "—"}</td><td><LayoutSelect label={`Mapear ${c}`} value={form.mapeamento[c] ?? "ignorar"} options={Object.entries(campos)} onChange={v => {
        const next = { ...form.mapeamento }; for (const key of Object.keys(next)) if (v !== "ignorar" && next[key] === v) next[key] = "ignorar"; next[c] = v as Campo; change({ mapeamento: next });
      }}/></td></tr>)}</tbody></table></div> : <p className="section-note">Nenhuma coluna disponível.</p>}</section>
      <section className="layout-section"><h2>2. Mais quatro perguntas</h2><p>Respondidas uma vez, valem para todas as planilhas deste cliente.</p>
        <div className="layout-question"><h3>Tem alguma linha que não deve virar nota?</h3><p>Linhas sem CPF/CNPJ ou sem valor nunca são emitidas. Você pode bloquear outros casos:</p><label className="layout-choice"><Checkbox checked={form.regras.pendencia_se.ativo} onCheckedChange={v => rules({ pendencia_se: { ...form.regras.pendencia_se, ativo: v === true } })}/><span>Não emitir quando a coluna</span></label><div className="pending-inputs"><LayoutSelect label="Coluna da regra de pendência" value={form.regras.pendencia_se.coluna} options={columns} disabled={!form.regras.pendencia_se.ativo} onChange={v => rules({ pendencia_se: { ...form.regras.pendencia_se, coluna: v } })}/><label htmlFor="pending-text">contiver o texto</label><Input id="pending-text" maxLength={500} disabled={!form.regras.pendencia_se.ativo} value={form.regras.pendencia_se.contem} onChange={e => rules({ pendencia_se: { ...form.regras.pendencia_se, contem: e.target.value } })}/></div><p className="section-note">Essas linhas aparecem na prévia do lote como pendência e ficam fora da emissão.</p></div>
        <div className="layout-question"><h3>De onde vem o texto 'Descrição do serviço'?</h3>{radios("Origem da descrição", form.regras.descricao_origem, [["modelo", "Do modelo do cadastro do cliente (recomendado). O sistema monta a frase e calcula os tributos aproximados nota a nota."], ["coluna", "Da coluna marcada como 'Descrição do serviço' na planilha. O sistema só acrescenta no fim a frase da Lei 12.741."]], v => rules({ descricao_origem: v as "modelo" | "coluna" }))}</div>
        <div className="layout-question"><h3>Qual é o mês de referência (competência) das notas?</h3>{radios("Origem da competência", form.competencia_origem, [["lote", "Eu informo ao subir a planilha"], ["coluna", "Está na coluna marcada como 'Competência (mês)'"], ["arquivo", "Está no nome do arquivo (ex.: notas_novembro_2026.xlsx)"]], v => change({ competencia_origem: v as LayoutForm["competencia_origem"] }))}</div>
        <div className="layout-question"><h3>Como saber se uma nota já foi emitida?</h3><p>Se a mesma planilha for enviada duas vezes, o sistema usa esta coluna para não emitir a nota de novo. Escolha uma coluna que identifique cada nota: matrícula, contrato, pedido ou o CPF/CNPJ.</p><LayoutSelect label="Coluna identificadora" value={form.coluna_identificador} options={columns} onChange={v => change({ coluna_identificador: v })}/><label className="layout-choice"><Checkbox checked={form.multiplas_por_identificador} onCheckedChange={v => change({ multiplas_por_identificador: v === true })}/><span>A mesma pessoa pode ter mais de uma nota no mês (ex.: dois filhos na escola). O sistema numera 1ª, 2ª nota…</span></label></div>
      </section></div><LayoutPreview form={form} cliente={cliente} exemplo={exemplo} arquivo={arquivo} municipio={municipio} referencia={referencia}/></div>
    </fieldset>
    {!validation.success && <p className="layout-validation">{[...new Set(validation.error.issues.map(i => i.message))].join(" ")}</p>}
    <footer className="client-actions"><Button variant="outline" type="button" disabled={mutation.isPending} onClick={() => { request.current++; setBusy(false); setForm(layoutInicial(cliente.id, saved)); setBook(null); setArquivo(""); setExemplo({}); setError(""); setSuccess(false); }}>Cancelar</Button><Button type="submit" disabled={!validation.success || busy || mutation.isPending}><Save/>{mutation.isPending ? "Salvando…" : "Salvar layout"}</Button></footer>
  </form>;
}
export function LayoutPage({ clientes, layouts, municipios }: { clientes: Prestador[]; layouts: Layout[]; municipios: Record<string, string> }) {
  const [id, setId] = useState(clientes[0]?.id ?? ""); const cliente = clientes.find(c => c.id === id);
  return <div><header className="page-heading"><div><h1>Layout da planilha</h1><p>Ensine uma vez como ler a planilha do cliente. A prévia ao lado mostra onde cada informação vai parar na nota.</p></div></header>
    <div className="layout-client field"><label>Cliente</label><LayoutSelect label="Cliente" value={id} options={clientes.map(c => [c.id, c.razao_social])} onChange={setId}/></div>
    {cliente ? <LayoutEditor key={cliente.id} cliente={cliente} saved={layouts.find(l => l.cliente_id === id)} municipio={municipios[String(cliente.cod_municipio_ibge)] ?? `IBGE ${cliente.cod_municipio_ibge}`}/> : <div className="empty-state"><FileSpreadsheet/><h3>Nenhum cliente ativo</h3><Button asChild variant="link"><Link to="/clientes/novo">Cadastrar cliente</Link></Button></div>}
  </div>;
}