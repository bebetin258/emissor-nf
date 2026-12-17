import { useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Upload, FileSpreadsheet, AlertCircle, LoaderCircle, ArrowLeft, ChevronDown, ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { TributacaoCampos } from "./tributacao-campos";
import { resumoTributacao, tributacaoDeCliente, tributacaoDiferenteDoCadastro, tributacaoLoteSchema, tributacaoPadrao, type TributacaoBaseForm, type TributacaoLoteForm } from "@/lib/emissor/tributacao";
import { LoteSelect, LoteSteps } from "./lotes-shared";
import { layoutInicial, layoutSchema } from "@/lib/emissor/layouts";
import { ambienteLote, certificadoPodeEmitir, competenciaISO, validarLinhas } from "@/lib/emissor/lotes";
import { lerLinhasLote } from "@/lib/emissor/lotes-planilha";
import { criarLote, validarLote, type getNovoLote } from "@/lib/emissor/lotes.functions";
import { supabase } from "@/integrations/supabase/client";
export function LoteNovo({ dados }: { dados: Awaited<ReturnType<typeof getNovoLote>> }) {
  const primeiroCliente = dados.clientes[0];
  const [id, setId] = useState(primeiroCliente?.id ?? ""); const [file, setFile] = useState<File | null>(null);
  const [tributacao, setTributacao] = useState<TributacaoLoteForm>(() => primeiroCliente ? tributacaoDeCliente(primeiroCliente) : { ...tributacaoPadrao, iss_retido: false });
  const [tributacaoAberta, setTributacaoAberta] = useState(true); const [errosTributacao, setErrosTributacao] = useState<Partial<Record<keyof TributacaoBaseForm, string>>>({});
  const [competencia, setCompetencia] = useState(""); const [amostra, setAmostra] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [estado, setEstado] = useState("");
  const input = useRef<HTMLInputElement>(null); const navigate = useNavigate(); const cache = useQueryClient();
  const validate = useServerFn(validarLote); const create = useServerFn(criarLote);
  const cliente = dados.clientes.find(c => c.id === id); const saved = dados.layouts.find(l => l.cliente_id === id);
  const tributacaoAlterada = cliente ? tributacaoDiferenteDoCadastro(tributacao, cliente) : false;
  const layout = saved ? layoutSchema.safeParse(layoutInicial(id, saved)) : null;
  const certificado = cliente && certificadoPodeEmitir(dados.certificados.find(c => c.cliente_id === id), cliente.cnpj, new Date().toISOString().slice(0, 10));
  function choose(f: File) { if (!/\.(xlsx|xls|csv)$/i.test(f.name)) { setError("Escolha um arquivo .xlsx, .xls ou .csv."); return; } setFile(f); setError(""); }
  async function validar() {
    if (!cliente || !saved || !layout?.success || !file || busy) return;
    if (layout.data.competencia_origem === "lote" && !/^\d{2}\/\d{4}$/.test(competencia)) { setError("Informe a competência no formato MM/AAAA."); return; }
    if (layout.data.competencia_origem === "lote" && !competenciaISO(competencia)) { setError("Informe uma competência válida."); return; }
    const tributacaoValidada = tributacaoLoteSchema.safeParse(tributacao);
    if (!tributacaoValidada.success) {
      const erros: Partial<Record<keyof TributacaoBaseForm, string>> = {};
      for (const issue of tributacaoValidada.error.issues) { const campo = issue.path[0]; if (typeof campo === "string") erros[campo as keyof TributacaoBaseForm] = issue.message; }
      setErrosTributacao(erros); setTributacaoAberta(true); setError("Revise a tributação deste lote."); return;
    }
    setErrosTributacao({}); setBusy(true); setError(""); let uploaded: string | null = null; let created = false;
    try {
      setEstado("Lendo e validando a planilha…");
      const rows = await lerLinhasLote(await file.arrayBuffer(), layout.data);
      if (!rows.length) throw new Error("A planilha não contém linhas de dados.");
      const preliminar = validarLinhas(rows, layout.data, competencia, file.name);
      const payload = { cliente_id: id, layout_revisao: saved.atualizado_em, ambiente: ambienteLote(cliente.status_emissao, amostra), amostra, tributacao: tributacaoValidada.data, competencia_tela: competencia, arquivo_nome: file.name, linhas: rows };
      setEstado("Verificando notas já emitidas…"); await validate({ data: payload });
      const comp = preliminar.find(r => r.competencia)?.competencia ?? new Date().toISOString().slice(0, 7);
      const safeName = file.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9._-]/g, "_").slice(-180);
      const path = `${id}/${comp}/${Date.now()}_${safeName}`;
      setEstado("Enviando a planilha original…");
      const upload = await supabase.storage.from("planilhas").upload(path, file, { upsert: false });
      if (upload.error) throw new Error("Não foi possível enviar a planilha original. Verifique sua conexão e tente novamente."); uploaded = path;
      setEstado("Preparando a prévia do lote…"); const result = await create({ data: { ...payload, arquivo_path: path } }); created = true;
      await cache.invalidateQueries({ queryKey: ["lotes"] }); await cache.invalidateQueries({ queryKey: ["painel"] });
      await navigate({ to: "/lotes/$id", params: { id: result.id } });
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível preparar o lote."); if (uploaded && !created) { const removal = await supabase.storage.from("planilhas").remove([uploaded]); if (removal.error) setError(v => `${v} A planilha enviada não pôde ser removida.`); } }
    finally { setBusy(false); setEstado(""); }
  }
  return <div className="lote-page"><header className="page-heading"><div><h1>Novo lote</h1><p>Envio e conferência da planilha de notas.</p></div></header><LoteSteps step={1}/><Button asChild variant="link" className="lote-back"><Link to="/lotes"><ArrowLeft/>Lotes</Link></Button>
    <form onSubmit={e => { e.preventDefault(); void validar(); }}><fieldset disabled={busy} className="lote-fieldset"><div className="lote-file-form"><div className="field"><label>Cliente</label><LoteSelect label="Cliente" value={id} options={dados.clientes.map(c => [c.id, c.razao_social])} onChange={v => { const proximo = dados.clientes.find(c => c.id === v); setId(v); if (proximo) setTributacao(tributacaoDeCliente(proximo)); setErrosTributacao({}); setAmostra(false); setFile(null); setCompetencia(""); setError(""); }}/></div>
    {cliente && <Collapsible open={tributacaoAberta} onOpenChange={setTributacaoAberta} className="lote-tax-card"><div className="lote-tax-heading"><CollapsibleTrigger asChild><Button type="button" variant="ghost" className="lote-tax-trigger"><ReceiptText/><span>Tributação deste lote</span><ChevronDown className="lote-tax-chevron"/></Button></CollapsibleTrigger>{tributacaoAlterada && <span className="pill pill-warning">Alterada neste lote</span>}<p>{resumoTributacao(tributacao)}</p></div><CollapsibleContent className="lote-tax-content"><TributacaoCampos key={id} prefix="lote" value={tributacao} onChange={next => setTributacao(atual => ({ ...atual, ...next }))} erros={errosTributacao}/><div className="field"><label>ISS retido</label><LoteSelect label="ISS retido" value={tributacao.iss_retido ? "true" : "false"} options={[["false", "Não"], ["true", "Sim"]]} onChange={v => setTributacao(atual => ({ ...atual, iss_retido: v === "true" }))}/></div></CollapsibleContent></Collapsible>}
    {!cliente && <div className="notice notice-warning">Nenhum cliente ativo disponível.</div>}
    {cliente && !layout?.success && <div className="notice notice-warning"><AlertCircle/><span>Configure o layout da planilha deste cliente antes</span><Button asChild variant="link"><Link to="/layouts">Configurar layout</Link></Button></div>}
    {cliente && !certificado && <div className="notice notice-warning"><AlertCircle/><span>Sem certificado válido: o lote não poderá ser emitido</span></div>}
    {cliente && <div className={`notice ${cliente.status_emissao === "producao" ? "notice-success" : "notice-info"}`}><AlertCircle/><span>{cliente.status_emissao === "producao" ? "Cliente liberado para produção: as notas deste lote são reais, com valor fiscal." : "Este cliente ainda está em homologação: as notas deste lote são de teste, sem valor fiscal. Depois de conferir, libere o cliente no cadastro."}</span></div>}
    {cliente?.status_emissao === "producao" && <label className="manual-check"><Checkbox checked={amostra} onCheckedChange={v => setAmostra(v === true)}/><span>Testar antes uma amostra de 3 notas em homologação</span></label>}
    {layout?.success && layout.data.competencia_origem === "lote" && <div className="field lote-competencia"><label htmlFor="lote-competencia">Competência (MM/AAAA)</label><Input id="lote-competencia" placeholder="MM/AAAA" inputMode="numeric" maxLength={7} value={competencia} onChange={e => { const digits = e.target.value.replace(/\D/g, "").slice(0, 6); setCompetencia(digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits); }}/></div>}
    <div className="lote-drop" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f && !busy) choose(f); }}><FileSpreadsheet/><strong>{file?.name ?? "Planilha de notas"}</strong><p>.xlsx, .xls ou .csv</p><Button type="button" variant="outline" disabled={!layout?.success} onClick={() => input.current?.click()}><Upload/>{file ? "Trocar arquivo" : "Selecionar arquivo"}</Button><input type="file" ref={input} hidden accept=".xlsx,.xls,.csv" onChange={e => { const f = e.target.files?.[0]; if (f) choose(f); e.target.value = ""; }}/></div>
    </div></fieldset>{error && <div className="notice notice-danger" role="alert">{error}</div>}{estado && <p className="lote-working" role="status"><LoaderCircle className="animate-spin"/>{estado}</p>}<footer className="client-actions"><Button type="submit" disabled={!layout?.success || !file || busy}>{busy ? <LoaderCircle className="animate-spin"/> : <FileSpreadsheet/>}Validar planilha</Button></footer></form>
  </div>;
}