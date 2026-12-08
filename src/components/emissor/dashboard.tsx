import { Link } from "@tanstack/react-router";
import { UsersRound, FileCheck2, Layers, TriangleAlert, Plus, ArrowUpRight, CalendarClock, Info, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { indicadores, clientesSemCertificado, ultimosLotes, type DadosPainel } from "@/lib/emissor/dashboard";
import { moeda, dataHora, competencia, ambienteNome, statusLote } from "@/lib/emissor/format";

export function Dashboard({ dados }: { dados?: DadosPainel }) {
  const valores = dados ? indicadores(dados, new Date()) : undefined;
  const recentes = dados ? ultimosLotes(dados.lotes) : [];
  return <>
    <div className="page-heading"><div><h1>Painel</h1><p>Visão geral das emissões de NFS-e por cliente.</p></div><Button asChild><Link to="/lotes/novo"><Plus/>Novo lote</Link></Button></div>
    <section className="metrics-grid" aria-label="Indicadores de emissão">
      <article className="metric-card"><div className="metric-top"><span>Clientes ativos</span><UsersRound/></div><strong>{valores?.clientesAtivos ?? "—"}</strong><p>Clientes com cadastro ativo</p></article>
      <article className="metric-card"><div className="metric-top"><span>Notas emitidas no mês</span><FileCheck2/></div><strong>{valores?.notasEmitidas ?? "—"}</strong><p>Produção: {valores ? moeda(valores.producao) : "—"}<br/>Homologação: {valores ? moeda(valores.homologacao) : "—"}</p></article>
      <article className="metric-card"><div className="metric-top"><span>Lotes aguardando aprovação</span><Layers/></div><strong>{valores?.aguardando ?? "—"}</strong><p>{valores ? `${valores.notasAguardando} notas · ${moeda(valores.valorAguardando)}` : "—"}</p></article>
      <article className="metric-card"><div className="metric-top"><span>Pendências</span><TriangleAlert/></div><strong className="text-warning-foreground">{valores?.pendencias ?? "—"}</strong><p>Nos lotes aguardando aprovação</p></article>
    </section>
    {dados && <section className="alerts-list" aria-label="Alertas">
      {dados.vencimentos.map(c => <Link key={c.cliente_id} to="/clientes/$id" params={{ id: c.cliente_id }} className="notice notice-danger"><CalendarClock/><span>Certificado do {c.razao_social} {c.situacao === "vencido" ? "está vencido" : `vence em ${c.dias_para_vencer} dias`}</span><ArrowUpRight/></Link>)}
      {clientesSemCertificado(dados).map(c => <Link key={c.id} to="/clientes/$id" params={{ id: c.id }} className="notice notice-warning"><TriangleAlert/><span>Certificado do {c.razao_social} não cadastrado</span><ArrowUpRight/></Link>)}
      {dados.lotes.filter(l => l.status === "aguardando_aprovacao").map(l => <Link key={l.id} to="/lotes/$id" params={{ id: l.id }} className="notice notice-info"><Info/><span>Lote de {l.razao_social} aguardando aprovação: {l.validas} notas e {l.pendencias} pendências</span><ArrowUpRight/></Link>)}
    </section>}
    <section className="lots-section"><div className="section-heading"><h2>Últimos lotes</h2><Button asChild variant="link"><Link to="/lotes">Ver todos <ChevronRight/></Link></Button></div>
      <div className="table-scroll"><table><thead><tr>{["Cliente", "Competência", "Ambiente", "Notas", "Valor", "Status", "Enviado em"].map(t => <th key={t}>{t}</th>)}</tr></thead><tbody>
        {recentes.map(l => <tr key={l.id}><td><Link className="row-link" to="/lotes/$id" params={{ id: l.id }}>{l.razao_social}</Link></td><td>{competencia(l.competencia)}</td><td>{ambienteNome(l.ambiente)}</td><td>{l.emitidas} de {l.validas}</td><td className="amount">{moeda(l.valor_total)}</td><td><span className={`status-pill ${l.status === "concluido" ? "status-success" : l.status === "erro" ? "status-danger" : l.status === "cancelado" ? "status-warning" : "status-info"}`}>{statusLote[l.status] ?? l.status}</span></td><td>{dataHora(l.criado_em)}</td></tr>)}
      </tbody></table></div>
      {!recentes.length && <div className="empty-state"><Layers/><h3>{dados ? "Nenhum lote enviado" : "Aguardando conexão com os dados"}</h3><p>{dados ? "Os lotes enviados aparecerão aqui." : "Os indicadores serão exibidos após conectar o banco existente."}</p></div>}
    </section>
  </>;
}
