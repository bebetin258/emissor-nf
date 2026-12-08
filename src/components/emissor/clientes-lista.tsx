import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Plus, Search, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { certificadoFiltro, regimes, situacaoCertificado } from "@/lib/emissor/clientes";
import { documento } from "@/lib/emissor/format";
import type { getClientes } from "@/lib/emissor/clientes.functions";
import { CertificadoBadge } from "./cliente-certificado";

export function ClientesLista({ dados, municipios }: { dados: Awaited<ReturnType<typeof getClientes>>; municipios: Record<string, string> }) {
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const certs = new Map(dados.certificados.map(c => [c.cliente_id, c] as const).reverse());
  const layouts = new Set(dados.layouts.map(l => l.cliente_id));
  const query = busca.trim().toLocaleLowerCase("pt-BR");
  const digits = busca.replace(/\D/g, "");
  const rows = dados.clientes.filter(c => (c.razao_social.toLocaleLowerCase("pt-BR").includes(query) || (digits.length > 0 && c.cnpj.replace(/\D/g, "").includes(digits))) && (filtro === "todos" || situacaoCertificado(certs.get(c.id) ?? null) === filtro));
  return <><div className="page-heading"><div><h1>Clientes</h1><p>Empresas para as quais você emite NFS-e. Cada uma tem o seu cabeçalho, certificado e layout de planilha.</p></div><Button asChild><Link to="/clientes/novo"><Plus/>Novo cliente</Link></Button></div>
    <div className="client-filters"><div className="field search-field"><label htmlFor="cliente-busca">Buscar cliente</label><div><Search/><Input id="cliente-busca" value={busca} onChange={e => setBusca(e.target.value)} maxLength={200} placeholder="Razão social ou CNPJ"/></div></div><div className="field"><label htmlFor="certificado-filtro">Certificado</label><Select value={filtro} onValueChange={v => { const value = certificadoFiltro.safeParse(v); if (value.success) setFiltro(value.data); }}><SelectTrigger id="certificado-filtro"><SelectValue/></SelectTrigger><SelectContent>{[["todos", "Todos"], ["valido", "Válido"], ["vencendo", "Vence em 30 dias"], ["vencido", "Vencido"], ["ausente", "Não cadastrado"]].map(([value, label]) => value && <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select></div></div>
    <div className="client-table"><div className="section-heading"><h2>{rows.length} {rows.length === 1 ? "cliente" : "clientes"}</h2></div><div className="table-scroll"><table><thead><tr>{["Cliente", "Município/UF", "Regime", "Serviço", "Certificado", "Emissão", "Layout", ""].map((name, i) => <th key={i} scope="col">{name}</th>)}</tr></thead><tbody>{rows.map(c => <tr key={c.id}><td className="client-name"><strong>{c.razao_social}</strong><small>{documento(c.cnpj)}</small></td><td>{municipios[String(c.cod_municipio_ibge)] ?? `IBGE ${c.cod_municipio_ibge}`} / {c.uf}</td><td className="regime-cell">{regimes[c.regime as keyof typeof regimes] ?? c.regime}</td><td>{c.codigo_tributacao_nacional}{c.codigo_tributacao_municipal ? ` / ${c.codigo_tributacao_municipal}` : ""}</td><td><CertificadoBadge certificado={certs.get(c.id) ?? null}/></td><td><span className={`status-pill ${c.status_emissao === "producao" ? "status-success" : "status-info"}`}>{c.status_emissao === "producao" ? "Liberado para produção" : "Em homologação"}</span></td><td><span className={`status-pill ${layouts.has(c.id) ? "status-success" : "status-warning"}`}>{layouts.has(c.id) ? "Configurado" : "Não configurado"}</span></td><td><Button asChild variant="link"><Link to="/clientes/$id" params={{ id: c.id }}>Editar<span className="sr-only"> {c.razao_social}</span></Link></Button></td></tr>)}</tbody></table></div>
    {!rows.length && <div className="empty-state"><UsersRound/><h3>{dados.clientes.length ? "Nenhum cliente encontrado" : "Nenhum cliente cadastrado"}</h3><p>{dados.clientes.length ? "Nenhum resultado para os filtros selecionados." : "Cadastre a primeira empresa para emitir NFS-e."}</p></div>}</div>
    <p className="section-note">Todo cliente começa em homologação e só emite em produção depois de liberado.</p>
  </>;
}