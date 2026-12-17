import { z } from "zod";
import type { Tables } from "@/integrations/supabase/types";
import { montarDescricao } from "./descricao";
import { refinarTributacao, tributacaoFields, tributacaoPadrao } from "./tributacao";

export type Cliente = Tables<"clientes">;
export type Certificado = Tables<"v_certificados">;
export type LoteTeste = Pick<Tables<"lotes">, "id" | "ambiente" | "status" | "emitidas" | "concluido_em">;
export const regimes = {
  simples_nacional: "Simples Nacional (ME/EPP)", mei: "MEI",
  simples_excesso: "Simples Nacional – excesso de sublimite", normal: "Lucro Presumido / Real",
};
export function cnpjValido(value: string) {
  const n = value.replace(/\D/g, "");
  if (!/^\d{14}$/.test(n) || /^(\d)\1{13}$/.test(n)) return false;
  const digit = (base: string) => {
    let weight = base.length - 7;
    const sum = [...base].reduce((total, char) => { const value = total + Number(char) * weight; weight = weight === 2 ? 9 : weight - 1; return value; }, 0);
    return sum % 11 < 2 ? 0 : 11 - sum % 11;
  };
  return digit(n.slice(0, 12)) === Number(n[12]) && digit(n.slice(0, 13)) === Number(n[13]);
}
const optionalText = (max: number) => z.string().trim().max(max).transform(v => v || null);
const percent = z.string().trim().transform(v => Number(v.replace(",", "."))).pipe(z.number().finite().min(0, "Informe entre 0 e 100%.").max(100, "Informe entre 0 e 100%."));
export const clienteSchema = z.object({
  cnpj: z.string().max(18).transform(v => v.replace(/\D/g, "")).refine(cnpjValido, "CNPJ inválido. Confira os dígitos."),
  razao_social: z.string().trim().min(1, "Informe a razão social.").max(200),
  inscricao_municipal: optionalText(30),
  cep: z.string().max(9).transform(v => v.replace(/\D/g, "")).refine(v => !v || /^\d{8}$/.test(v), "Informe um CEP com 8 dígitos.").transform(v => v || null),
  logradouro: optionalText(200), numero: optionalText(20), bairro: optionalText(100),
  cod_municipio_ibge: z.string().regex(/^\d{7}$/, "Informe os 7 dígitos do município.").transform(Number).pipe(z.number().int().min(1000000, "Informe um código IBGE de 7 dígitos válido.").max(9999999)),
  uf: z.string().pipe(z.enum(["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"], { error: "Selecione a UF." })),
  email: z.string().trim().max(255).refine(v => !v || z.email().safeParse(v).success, "Informe um e-mail válido.").transform(v => v || null),
  telefone: z.string().max(20).transform(v => v.replace(/\D/g, "")).refine(v => !v || /^\d{10,11}$/.test(v), "Informe DDD e telefone.").transform(v => v || null),
  regime: z.enum(["simples_nacional", "mei", "simples_excesso", "normal"]),
  codigo_tributacao_nacional: z.string().trim().regex(/^\d{2}\.\d{2}\.\d{2}$/, "Use o formato 00.00.00."),
  codigo_tributacao_municipal: optionalText(30),
  codigo_nbs: z.string().max(15).transform(v => v.replace(/\D/g, "")).refine(v => !v || /^\d{9}$/.test(v), "O NBS deve ter 9 dígitos.").transform(v => v || null),
  iss_retido: z.boolean(), ...tributacaoFields, aliquota_federal: percent, aliquota_estadual: percent, aliquota_municipal: percent,
  descricao_modelo: z.string().trim().min(1, "Informe o modelo da descrição.").max(2000),
  serie_dps: z.string().regex(/^\d{1,5}$/, "Informe uma série de 1 a 49999.").refine(v => Number(v) >= 1 && Number(v) <= 49999, "Informe uma série de 1 a 49999.").transform(v => String(Number(v))),
  proximo_numero_dps: z.string().regex(/^\d+$/, "Informe um número inteiro positivo.").transform(Number).pipe(z.number().int().min(1).max(2147483647)),
}).superRefine((v, ctx) => {
  if (Math.round((v.aliquota_federal + v.aliquota_estadual + v.aliquota_municipal) * 10000) / 10000 > 100) ctx.addIssue({ code: "custom", path: ["aliquota_municipal"], message: "A soma dos tributos não pode ultrapassar 100%." });
  refinarTributacao(v, ctx);
}).transform(v => ({ ...v, aliquota_tributos_aproximada: Math.round((v.aliquota_federal + v.aliquota_estadual + v.aliquota_municipal) * 10000) / 10000 }));
export type ClienteForm = z.input<typeof clienteSchema>;
export type ClienteSalvo = z.output<typeof clienteSchema>;
export const defaults: ClienteForm = {
  cnpj: "", razao_social: "", inscricao_municipal: "", cep: "", logradouro: "", numero: "", bairro: "", cod_municipio_ibge: "", uf: "", email: "", telefone: "",
  regime: "simples_nacional", codigo_tributacao_nacional: "", codigo_tributacao_municipal: "", codigo_nbs: "", iss_retido: false,
  ...tributacaoPadrao, aliquota_federal: "0", aliquota_estadual: "0", aliquota_municipal: "0", descricao_modelo: "Serviço prestado em {mes}/{ano}{aluno} OBS: Lei 12741/2012 valor aproximado tributos R$ {valor_tributos} aliquota {aliquota}%", serie_dps: "900", proximo_numero_dps: "1",
};
export function formFromCliente(c: Cliente): ClienteForm {
  return Object.fromEntries(Object.entries(defaults).map(([key, fallback]) => {
    const value = c[key as keyof Cliente];
    return [key, typeof fallback === "boolean" ? value === true : String(value ?? fallback)];
  })) as ClienteForm;
}
export function tributacaoAlterada(a: Pick<Cliente, "regime" | "codigo_tributacao_nacional" | "codigo_tributacao_municipal" | "codigo_nbs" | "piscofins_cst" | "tp_ret_pis_cofins" | "destacar_ibscbs" | "ibscbs_cst" | "ibscbs_cclasstrib" | "ibscbs_cindop">, b: ClienteSalvo) {
  return a.regime !== b.regime || a.codigo_tributacao_nacional.replace(/\D/g, "") !== b.codigo_tributacao_nacional.replace(/\D/g, "") || (a.codigo_tributacao_municipal ?? "") !== (b.codigo_tributacao_municipal ?? "") || (a.codigo_nbs ?? "").replace(/\D/g, "") !== (b.codigo_nbs ?? "") ||
    a.piscofins_cst !== b.piscofins_cst || a.tp_ret_pis_cofins !== b.tp_ret_pis_cofins || a.destacar_ibscbs !== b.destacar_ibscbs || a.ibscbs_cst !== b.ibscbs_cst || a.ibscbs_cclasstrib !== b.ibscbs_cclasstrib || (a.ibscbs_cindop ?? "") !== (b.ibscbs_cindop ?? "");
}
export function podeLiberar(cert: Certificado | null, teste: LoteTeste | null, conferidos: boolean) {
  return Boolean(cert?.ativo && cert.situacao && cert.situacao !== "vencido" && teste?.ambiente === "homologacao" && teste.status === "concluido" && teste.emitidas > 0 && conferidos);
}
export const certificadoFiltro = z.enum(["todos", "valido", "vencendo", "vencido", "ausente"]);
export function situacaoCertificado(c: Certificado | null) {
  if (!c?.ativo) return "ausente";
  if (c.situacao === "vencido" || (c.dias_para_vencer !== null && c.dias_para_vencer < 0)) return "vencido";
  if (c.dias_para_vencer !== null && c.dias_para_vencer <= 30) return "vencendo";
  return "valido";
}
export function exemploDescricao(modelo: string, aliquota: number, now: Date) {
  return montarDescricao(modelo, now.getMonth() + 1, now.getFullYear(), "NOME", 1000, aliquota, "SERVIÇO");
}
export function dataBR(value: string | null) {
  if (!value) return "—";
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("pt-BR").format(date);
}
export const certificadoResposta = z.object({ cnpj_titular: z.string().max(18), titular_nome: z.string().max(200).nullable(), valido_ate: z.string().regex(/^\d{4}-\d{2}-\d{2}/), cnpj_confere: z.boolean() });