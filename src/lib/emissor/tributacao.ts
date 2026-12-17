import { z } from "zod";

export const pisCofinsOpcoes: [string, string][] = [
  ["08", "08 – Sem incidência (Simples Nacional)"],
  ["06", "06 – Alíquota zero"],
  ["07", "07 – Isenta"],
  ["09", "09 – Com suspensão"],
  ["01", "01 – Tributável (alíquota básica)"],
  ["49", "49 – Outras operações de saída"],
  ["99", "99 – Outras operações"],
];
export const retencaoOpcoes: [string, string][] = [
  ["0", "0 – Não retidos"],
  ["3", "3 – PIS/COFINS/CSLL retidos"],
  ["4", "4 – PIS/COFINS retidos, CSLL não retido"],
  ["8", "8 – PIS/COFINS não retidos, CSLL retido"],
];
export const ibscbsOpcoes: [string, string][] = [
  ["000", "000 / 000001 – Tributada integralmente"],
  ["200", "200 – Alíquota reduzida"],
  ["410", "410 – Imunidade e não incidência"],
];
export const cindopOpcoes = [
  { codigo: "030101", descricao: "Atendimento presencial no endereço da empresa (ex.: escola, academia, clínica, salão)", resumo: "presencial na empresa" },
  { codigo: "030102", descricao: "Atendimento presencial no endereço do cliente (ex.: aula particular, atendimento em casa)", resumo: "presencial no cliente" },
  { codigo: "100301", descricao: "Consultoria, assessoria e serviços em geral para clientes no Brasil", resumo: "consultoria no Brasil" },
  { codigo: "100302", descricao: "Serviços para clientes fora do Brasil", resumo: "serviços fora do Brasil" },
  { codigo: "050101", descricao: "Conserto ou manutenção de equipamento na empresa", resumo: "manutenção na empresa" },
  { codigo: "050102", descricao: "Conserto ou manutenção de equipamento no local do cliente", resumo: "manutenção no local do cliente" },
  { codigo: "020201", descricao: "Obras, reformas e serviços em imóveis", resumo: "obras e reformas" },
  { codigo: "040101", descricao: "Organização de eventos, feiras e congressos", resumo: "eventos, feiras e congressos" },
  { codigo: "060101", descricao: "Transporte de passageiros", resumo: "transporte de passageiros" },
] as const;
export function resumoCindOp(codigo: string) {
  const nome = cindopOpcoes.find(opcao => opcao.codigo === codigo)?.resumo;
  return nome ? `${codigo} - ${nome}` : codigo;
}
export const tributacaoPadrao = {
  piscofins_cst: "08", tp_ret_pis_cofins: "0", destacar_ibscbs: true,
  ibscbs_cst: "000", ibscbs_cclasstrib: "000001", ibscbs_cindop: "",
} as const;
export const tributacaoFields = {
  piscofins_cst: z.enum(["08", "06", "07", "09", "01", "49", "99"]),
  tp_ret_pis_cofins: z.enum(["0", "3", "4", "8"]),
  destacar_ibscbs: z.boolean(),
  ibscbs_cst: z.enum(["000", "200", "410"]),
  ibscbs_cclasstrib: z.string().trim().regex(/^\d{6}$/, "Informe o cClassTrib com 6 dígitos."),
  ibscbs_cindop: z.union([z.string().trim().max(6, "Informe o cIndOp com 6 dígitos."), z.null()]).transform(v => v || null),
};
export function refinarTributacao(v: { destacar_ibscbs: boolean; ibscbs_cst: string; ibscbs_cclasstrib: string; ibscbs_cindop: string | null }, ctx: z.RefinementCtx) {
  const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
  if (v.ibscbs_cst === "000" && v.ibscbs_cclasstrib !== "000001") issue("ibscbs_cclasstrib", "Para tributação integral, use o cClassTrib 000001.");
  if (v.ibscbs_cindop && !/^\d{6}$/.test(v.ibscbs_cindop)) issue("ibscbs_cindop", "Informe o cIndOp com 6 dígitos.");
  if (v.destacar_ibscbs && (v.ibscbs_cst === "000" || v.ibscbs_cst === "200") && !v.ibscbs_cindop) issue("ibscbs_cindop", "Informe o cIndOp com 6 dígitos para esta situação.");
}
export const tributacaoBaseSchema = z.object(tributacaoFields);
export const tributacaoLoteBaseSchema = z.object({ ...tributacaoFields, iss_retido: z.boolean() });
export const tributacaoSchema = tributacaoBaseSchema.superRefine(refinarTributacao);
export const tributacaoLoteSchema = tributacaoLoteBaseSchema.superRefine(refinarTributacao);
export type TributacaoBaseForm = Omit<z.input<typeof tributacaoSchema>, "ibscbs_cindop"> & { ibscbs_cindop: string };
export type TributacaoBase = z.output<typeof tributacaoSchema>;
export type TributacaoLoteForm = Omit<z.input<typeof tributacaoLoteSchema>, "ibscbs_cindop"> & { ibscbs_cindop: string };
export type TributacaoLote = z.output<typeof tributacaoLoteSchema>;
export type TributacaoResumoValores = { piscofins_cst: string; tp_ret_pis_cofins: string; destacar_ibscbs: boolean; ibscbs_cst: string; ibscbs_cclasstrib: string; ibscbs_cindop: string | null; iss_retido?: boolean };

export function tributacaoDeCliente(c: TributacaoResumoValores & { iss_retido: boolean }): TributacaoLoteForm {
  const parsed = tributacaoLoteBaseSchema.parse({ ...c, ibscbs_cindop: c.ibscbs_cindop ?? "" });
  return { ...parsed, ibscbs_cindop: parsed.ibscbs_cindop ?? "" };
}
export function tributacaoDiferenteDoCadastro(t: TributacaoResumoValores, c: TributacaoResumoValores) {
  return t.piscofins_cst !== c.piscofins_cst || t.tp_ret_pis_cofins !== c.tp_ret_pis_cofins || t.destacar_ibscbs !== c.destacar_ibscbs ||
    t.ibscbs_cst !== c.ibscbs_cst || t.ibscbs_cclasstrib !== c.ibscbs_cclasstrib || (t.ibscbs_cindop ?? "") !== (c.ibscbs_cindop ?? "") ||
    (t.iss_retido !== undefined && c.iss_retido !== undefined && t.iss_retido !== c.iss_retido);
}
const pisResumo: Record<string, string> = { "08": "sem incidência", "06": "alíquota zero", "07": "isenta", "09": "com suspensão", "01": "tributável", "49": "outras operações de saída", "99": "outras operações" };
const retResumo: Record<string, string> = { "0": "não retidos", "3": "PIS/COFINS/CSLL retidos", "4": "PIS/COFINS retidos, CSLL não retido", "8": "PIS/COFINS não retidos, CSLL retido" };
export function nomePisCofins(codigo: string) { return pisCofinsOpcoes.find(([v]) => v === codigo)?.[1] ?? codigo; }
export function nomeRetencao(codigo: string) { return retencaoOpcoes.find(([v]) => v === codigo)?.[1] ?? codigo; }
export function nomeIbsCbs(t: Pick<TributacaoResumoValores, "destacar_ibscbs" | "ibscbs_cst" | "ibscbs_cclasstrib" | "ibscbs_cindop">) {
  if (!t.destacar_ibscbs) return "Não destacados";
  const nome = ibscbsOpcoes.find(([v]) => v === t.ibscbs_cst)?.[1] ?? t.ibscbs_cst;
  const classe = t.ibscbs_cst === "000" ? nome : `${nome} · cClassTrib ${t.ibscbs_cclasstrib}`;
  return `${classe}${t.ibscbs_cindop ? ` · cIndOp ${t.ibscbs_cindop}` : ""}`;
}
export function resumoTributacao(t: TributacaoResumoValores) {
  const cindop = t.ibscbs_cindop ? ` (${resumoCindOp(t.ibscbs_cindop)})` : "";
  const ibscbs = !t.destacar_ibscbs ? "IBS/CBS não destacados" : t.ibscbs_cst === "000" ? `IBS/CBS integral${cindop}` :
    t.ibscbs_cst === "200" ? `IBS/CBS alíquota reduzida${cindop}` : `IBS/CBS imunidade e não incidência${cindop}`;
  return [`PIS/COFINS ${pisResumo[t.piscofins_cst] ?? t.piscofins_cst}`, retResumo[t.tp_ret_pis_cofins] ?? t.tp_ret_pis_cofins, ibscbs,
    ...(t.iss_retido === undefined ? [] : [`ISS ${t.iss_retido ? "retido" : "não retido"}`])].join(" · ");
}
export function lerTributacaoLote(value: unknown) {
  const parsed = tributacaoLoteSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
