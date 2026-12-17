import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ArrowLeft, Download, LoaderCircle, Plus, RotateCcw, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { ambienteNome, competencia, moeda, statusLote } from "@/lib/emissor/format";
import { amostraAprovada, mostrarExclusaoDetalhe, nomesStatusNota, podeAprovar, progressoNotas, type LinhaValidada } from "@/lib/emissor/lotes";
import { baixarPendencias } from "@/lib/emissor/lotes-planilha";
import { aprovarLote, arquivoLote, reprocessarLote, type getLote } from "@/lib/emissor/lotes.functions";
import { LoteMetric, LoteSelect, LoteSteps, NotasLoteTabela } from "./lotes-shared";
import { LoteExcluir } from "./lote-excluir";
import { LoteAmostra } from "./lote-amostra";
import { lerTributacaoLote, resumoTributacao } from "@/lib/emissor/tributacao";
type DadosLote = Awaited<ReturnType<typeof getLote>>;
export function LoteDetalhe({ dados }: { dados: DadosLote }) {
  const { lote, notas, cliente, certificadoValido } = dados;
  const [confirmacao, setConfirmacao] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false); const [filtro, setFiltro] = useState("todos"); const [realtimeError, setRealtimeError] = useState(false);
  const cache = useQueryClient(); const navigate = useNavigate();
  const approve = useServerFn(aprovarLote); const retry = useServerFn(reprocessarLote); const getFile = useServerFn(arquivoLote);
  const previa = lote.status === "aguardando_aprovacao"; const working = lote.status === "na_fila" || lote.status === "emitindo"; const result = lote.status === "concluido" || lote.status === "erro";
  const stats = progressoNotas(notas); const ready = notas.filter(n => n.status === "na_fila"); const pending = notas.filter(n => n.status === "pendencia"); const already = notas.filter(n => n.status === "ja_emitida");
  const tributacao = lerTributacaoLote(lote.tributacao);
  useEffect(() => { setConfirmacao(""); setError(""); setFiltro("todos"); }, [lote.id]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const invalidate = () => { if (timer) return; timer = setTimeout(() => { timer = undefined; void cache.invalidateQueries({ queryKey: ["lote", lote.id] }); void cache.invalidateQueries({ queryKey: ["lotes"] }); void cache.invalidateQueries({ queryKey: ["painel"] }); }, 250); };
    const channel = supabase.channel(`lote-${lote.id}-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "lotes", filter: `id=eq.${lote.id}` }, invalidate)
      .on("postgres_changes", { event: "*", schema: "public", table: "notas", filter: `lote_id=eq.${lote.id}` }, invalidate)
      .subscribe(status => { setRealtimeError(status === "CHANNEL_ERROR" || status === "TIMED_OUT"); if (status === "SUBSCRIBED") invalidate(); });
    return () => { if (timer) clearTimeout(timer); void supabase.removeChannel(channel); };
  }, [lote.id, cache]);
  async function action(fn: () => Promise<unknown>) {
    if (busy) return; setBusy(true); setError("");
    try { await fn(); await cache.invalidateQueries({ queryKey: ["lote", lote.id] }); await cache.invalidateQueries({ queryKey: ["lotes"] }); await cache.invalidateQueries({ queryKey: ["painel"] }); }
    catch (e) { setError(e instanceof Error ? e.message : "Não foi possível concluir a operação."); await cache.invalidateQueries({ queryKey: ["lote", lote.id] }); }
    finally { setBusy(false); }
  }
  async function download(arquivo: "relatorio_path" | "planilha_resultado_path" | "zip_path") {
    const r = await getFile({ data: { id: lote.id, arquivo } }); const a = document.createElement("a"); a.href = r.url; a.target = "_blank"; a.rel = "noopener noreferrer"; document.body.append(a); a.click(); a.remove();
  }
  async function pendencias() {
    const rows: LinhaValidada[] = pending.map(n => ({ linha_planilha: n.linha_planilha ?? 0, id_externo: n.id_externo, competencia: n.competencia, tomador_documento: n.tomador_documento ?? "", tomador_nome: n.tomador_nome ?? "", valor: n.valor, mensagem: n.mensagem, status: "pendencia", dados: { cpf_cnpj_tomador: n.tomador_documento ?? "", nome_tomador: n.tomador_nome ?? "", email_tomador: "", valor: n.valor, aluno: "", competencia: n.competencia, endereco_tomador: "", cep_tomador: "", municipio_tomador: "", servico: "" } }));
    await baixarPendencias(rows);
  }
  const approved = podeAprovar(lote, cliente.status_emissao, certificadoValido, confirmacao) && cliente.ativo;
  const recent = notas.filter(n => ["emitida", "rejeitada", "incerta"].includes(n.status)).sort((a, b) => (b.processado_em ?? b.criado_em).localeCompare(a.processado_em ?? a.criado_em)).slice(0, 10);
  return <div className="lote-page"><header className="page-heading"><div><h1>{previa ? "Prévia do lote" : working ? lote.amostra ? "Enviando amostra em homologação…" : "Emitindo notas…" : result ? "Resultado do lote" : "Detalhes do lote"}</h1><p>{cliente.razao_social} · {lote.arquivo_nome}</p></div><span className={`status-pill ${lote.ambiente === "producao" ? "status-success" : "status-info"}`}>{lote.amostra ? "Homologação · amostra" : ambienteNome(lote.ambiente)}{lote.competencia ? ` · ${competencia(lote.competencia)}` : ""}</span></header>
    <LoteSteps step={previa ? 2 : working ? 3 : result ? 4 : 1}/>{(previa || result) && <section className="lote-tax-summary"><strong>Tributação deste lote</strong><p>{tributacao ? resumoTributacao(tributacao) : "Tributação não registrada neste lote."}</p></section>}<Button asChild variant="link" className="lote-back"><Link to="/lotes"><ArrowLeft/>Lotes</Link></Button>
    {mostrarExclusaoDetalhe(lote.status, notas) && <LoteExcluir lote={lote} cliente={cliente.razao_social} disabled={busy} onSuccess={() => navigate({ to: "/lotes", search: { excluido: true } })}/>}
    {error && <div className="notice notice-danger" role="alert"><AlertCircle/><span>{error}</span></div>}
    {realtimeError && <p className="section-note">Reconectando acompanhamento…</p>}
    {previa && <><div className="metrics-grid lote-metrics"><LoteMetric title="Linhas lidas" value={lote.total_linhas ?? notas.length}/><LoteMetric title="Prontas para emitir" value={ready.length} detail={moeda(lote.valor_total ?? 0)}/><LoteMetric title="Com pendência" value={pending.length}/></div>
      {lote.amostra && <div className="notice notice-info">Somente as primeiras {ready.length} notas válidas desta planilha serão testadas em homologação.</div>}
      {!certificadoValido && <div className="notice notice-warning"><AlertCircle/><span>Sem certificado válido: o lote não poderá ser emitido</span><Button asChild variant="link"><Link to="/clientes/$id" params={{ id: cliente.id }}>Ver cadastro</Link></Button></div>}
      <Tabs defaultValue="validas" className="lote-tabs"><TabsList><TabsTrigger value="validas">Válidas ({ready.length})</TabsTrigger><TabsTrigger value="pendencias">Pendências ({pending.length})</TabsTrigger><TabsTrigger value="ja_emitidas">Já emitidas ({already.length})</TabsTrigger></TabsList><TabsContent value="validas"><NotasLoteTabela notas={ready} endereco/></TabsContent><TabsContent value="pendencias">{pending.length > 0 && <Button type="button" variant="outline" className="lote-download" disabled={busy} onClick={() => void action(pendencias)}><Download/>Baixar pendências (.xlsx)</Button>}<NotasLoteTabela notas={pending}/></TabsContent><TabsContent value="ja_emitidas"><NotasLoteTabela notas={already}/></TabsContent></Tabs>
      {lote.ambiente === "producao" && <div className="lote-production-confirm notice-danger"><AlertCircle/><div><p>Serão emitidas {ready.length} notas reais, com valor fiscal. Digite EMITIR para confirmar.</p><label htmlFor="confirmar-emissao">Confirmação de emissão em produção</label><Input id="confirmar-emissao" value={confirmacao} onChange={e => setConfirmacao(e.target.value)} placeholder="EMITIR" autoComplete="off" disabled={busy}/></div></div>}
      <footer className="client-actions"><Button type="button" variant="outline" disabled={busy} onClick={() => void navigate({ to: "/lotes" })}><ArrowLeft/>Voltar</Button><Button type="button" className={lote.ambiente === "producao" ? "button-success" : ""} disabled={!approved || busy} onClick={() => void action(async () => { await approve({ data: { id: lote.id, confirmacao, validas: ready.length } }); })}>{busy ? <LoaderCircle className="animate-spin"/> : <CheckCircle2/>}{lote.amostra ? `Enviar amostra de ${ready.length} notas · Homologação` : lote.ambiente === "producao" ? `Emitir ${ready.length} notas · Produção` : `Emitir ${ready.length} notas de teste · Homologação`}</Button></footer>
    </>}
    {working && <><section className={`lote-progress ${lote.ambiente === "producao" ? "lote-progress-production" : ""}`}><div><strong>{stats.processadas} de {stats.total}</strong><span>{Math.round(stats.percentual)}%</span></div><Progress value={stats.percentual} aria-label="Progresso da emissão"/>{lote.status === "na_fila" && stats.processadas === 0 && <p>Aguardando o serviço de emissão…</p>}</section><div className="metrics-grid lote-metrics"><LoteMetric title="Emitidas" value={stats.emitidas}/><LoteMetric title="Rejeitadas" value={stats.rejeitadas}/><LoteMetric title="Na fila" value={stats.naFila}/></div><h2 className="lote-section-title">Últimas notas processadas</h2><NotasLoteTabela notas={recent}/></>}
    {result && <><div className="metrics-grid lote-metrics"><LoteMetric title={`Emitidas · ${ambienteNome(lote.ambiente)}`} value={stats.emitidas}/><LoteMetric title="Rejeitadas pela Sefin" value={stats.rejeitadas}/><LoteMetric title="Pendências (não enviadas)" value={pending.length}/></div>{lote.mensagem && <div className={`notice ${lote.status === "erro" ? "notice-danger" : "notice-info"}`}>{lote.mensagem}</div>}
      <div className="lote-result-filter field"><label>Status das notas</label><LoteSelect label="Status das notas" value={filtro} options={[["todos", "Todas as notas"], ...Object.entries(nomesStatusNota)]} onChange={setFiltro}/></div><NotasLoteTabela key={filtro} notas={notas.filter(n => filtro === "todos" || n.status === filtro)}/>
      <section className="lote-files"><h2>Arquivos do lote</h2><div>{([["relatorio_path", "Relatório (.xlsx)"], ["planilha_resultado_path", "Planilha original com as chaves"], ["zip_path", "PDFs e XMLs (.zip)"]] as const).filter(([key]) => lote[key]).map(([key, title]) => <Button type="button" variant="outline" key={key} disabled={busy} onClick={() => void action(() => download(key))}><Download/>{title}</Button>)}</div>{!lote.relatorio_path && !lote.planilha_resultado_path && !lote.zip_path && <p className="section-note">Nenhum arquivo de resultado disponível.</p>}</section>
      {lote.ambiente === "homologacao" && !lote.amostra && <div className="notice notice-info"><AlertCircle/><span>Notas de teste conferidas? O próximo passo é liberar o cliente para produção</span><Button asChild variant="link"><Link to="/clientes/$id" params={{ id: cliente.id }}>Cadastro do cliente</Link></Button></div>}
      {amostraAprovada(lote) && <LoteAmostra key={lote.id} lote={lote}/>}
      <footer className="lote-result-actions"><Button asChild><Link to="/lotes/novo"><Plus/>Novo lote</Link></Button><Button asChild variant="outline"><Link to="/notas">Ver notas emitidas</Link></Button>{stats.rejeitadas > 0 && <Button variant="outline" type="button" disabled={busy || !certificadoValido || (lote.ambiente === "producao" && cliente.status_emissao !== "producao")} onClick={() => void action(() => retry({ data: { id: lote.id } }))}><RotateCcw/>Reprocessar {stats.rejeitadas} rejeitadas</Button>}</footer>
    </>}
    {!previa && !working && !result && <><div className="notice notice-warning"><span>{statusLote[lote.status] ?? lote.status}{lote.mensagem ? ` · ${lote.mensagem}` : ""}</span></div><NotasLoteTabela notas={notas}/></>}
  </div>;
}