import { dataBR } from "./clientes";
import { dataHora, statusLote } from "./format";
export const tiposAuditoria: Record<string, string> = { clientes: "Cliente", certificados: "Certificado", layouts: "Layout", lotes: "Lote" };
export const classeTipo: Record<string, string> = { clientes: "status-success", certificados: "status-warning", layouts: "status-purple", lotes: "status-info" };
export const nomesCampos: Record<string, string> = {
  razao_social: "Razão social", regime: "Regime", codigo_tributacao_nacional: "Código de tributação nacional", codigo_tributacao_municipal: "Código municipal",
  codigo_nbs: "NBS", iss_retido: "ISS retido", piscofins_cst: "PIS/COFINS", tp_ret_pis_cofins: "Retenção de PIS/COFINS/CSLL", destacar_ibscbs: "Destacar IBS/CBS", ibscbs_cst: "Situação do IBS/CBS", ibscbs_cclasstrib: "cClassTrib", ibscbs_cindop: "cIndOp", aliquota_federal: "Tributos aproximados federais", aliquota_estadual: "Tributos aproximados estaduais",
  aliquota_municipal: "Tributos aproximados municipais", aliquota_tributos_aproximada: "Tributos aproximados (total)", descricao_modelo: "Modelo da descrição",
  serie_dps: "Série da DPS", proximo_numero_dps: "Próximo número da DPS", status_emissao: "Status de emissão", liberado_em: "Liberado em", ativo: "Ativo",
  mapeamento: "Colunas da planilha", regras: "Regras de leitura", competencia_origem: "Origem da competência", coluna_identificador: "Coluna identificadora",
  multiplas_por_identificador: "Mais de uma nota por identificador", status: "Status", aprovado_em: "Aprovado em", tributacao: "Tributação do lote",
};
const statusNomes: Record<string, string> = { ...statusLote, homologacao: "Homologação", producao: "Produção" };
export function formatarValor(campo: string, v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "boolean") return v ? "Sim" : "Não";
  if (typeof v === "object") return "alterado";
  if (campo.startsWith("aliquota")) { const n = Number(v); return Number.isFinite(n) ? `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 4 }).format(n)}%` : String(v); }
  if (typeof v === "string") {
    if (campo === "status" || campo === "status_emissao") return statusNomes[v] ?? v;
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return dataBR(v);
    if (/^\d{4}-\d{2}-\d{2}T/.test(v)) return dataHora(v);
  }
  return String(v);
}
export function linhasAlteracao(acao: string, alteracoes: unknown): string[] {
  if (acao !== "alteracao" || !alteracoes || typeof alteracoes !== "object" || Array.isArray(alteracoes)) return [];
  return Object.entries(alteracoes as Record<string, unknown>).map(([campo, mud]) => {
    const nome = nomesCampos[campo] ?? campo;
    const m = (mud && typeof mud === "object" ? mud : {}) as Record<string, unknown>;
    if ((m["de"] && typeof m["de"] === "object") || (m["para"] && typeof m["para"] === "object")) return `${nome}: alterado`;
    return `${nome}: de ${formatarValor(campo, m["de"])} para ${formatarValor(campo, m["para"])}`;
  });
}
export function inicioPeriodo(periodo: string, now: Date): string | null {
  if (periodo === "tudo") return null;
  if (periodo === "mes") return new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  return new Date(now.getTime() - 30 * 86400000).toISOString();
}
export function descricaoLote(e: { tabela: string; acao: string; descricao: string | null }): string | null {
  return e.tabela === "lotes" && e.acao === "exclusao" ? `Lote excluído${e.descricao ? ` · ${e.descricao}` : ""}` : e.descricao;
}
/** Certificate deactivation reads as removal, or replacement when the client has a newer active certificate. */
export function descricaoCertificado(e: { tabela: string; acao: string; quando: string; cliente_id: string | null; descricao: string | null }, alteracoes: unknown, ativos: { cliente_id: string; criado_em: string }[]): string | null {
  if (e.tabela !== "certificados" || e.acao !== "alteracao" || !alteracoes || typeof alteracoes !== "object") return e.descricao;
  const ativo = (alteracoes as Record<string, unknown>)["ativo"] as { de?: unknown; para?: unknown } | undefined;
  if (!ativo || ativo.de !== true || ativo.para !== false) return e.descricao;
  const substituido = ativos.some(c => c.cliente_id === e.cliente_id && new Date(c.criado_em).getTime() > new Date(e.quando).getTime());
  return substituido ? "Certificado substituído" : "Certificado removido";
}
