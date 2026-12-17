import { z } from "zod";
import type { Tables } from "@/integrations/supabase/types";
import { meses } from "./descricao";
export const campos = {
  cpf_cnpj_tomador: "CPF/CNPJ do tomador", nome_tomador: "Nome do tomador", email_tomador: "E-mail do tomador",
  valor: "Valor do serviço", descricao: "Descrição do serviço", competencia: "Competência (mês)", aluno: "Nome do aluno",
  endereco_tomador: "Endereço do tomador", cep_tomador: "CEP do tomador", municipio_tomador: "Município do tomador", servico: "Serviço (ex.: nível de ensino)", ignorar: "Não usar",
};
export type Campo = keyof typeof campos;
export const layoutSchema = z.object({
  cliente_id: z.uuid(), aba: z.string().max(255).nullable(), linha_cabecalho: z.number().int().min(1).max(1048576),
  mapeamento: z.record(z.string().min(1).max(255), z.enum(Object.keys(campos) as [Campo, ...Campo[]])),
  competencia_origem: z.enum(["lote", "coluna", "arquivo"]), coluna_identificador: z.string().min(1, "Escolha a coluna identificadora."),
  multiplas_por_identificador: z.boolean(),
  regras: z.object({ colunas: z.array(z.string().min(1).max(255)).min(1).max(16384), descricao_origem: z.enum(["modelo", "coluna"]),
    pendencia_se: z.object({ ativo: z.boolean(), coluna: z.string(), contem: z.string().max(500) }).strict(),
  }).strict(),
}).strict().superRefine((v, ctx) => {
  const issue = (message: string) => ctx.addIssue({ code: "custom", message });
  const mapped = Object.values(v.mapeamento);
  for (const campo of ["cpf_cnpj_tomador", "nome_tomador", "valor"] as const) if (!mapped.includes(campo)) issue(`Mapeie ${campos[campo]}.`);
  if (v.regras.descricao_origem === "coluna" && !mapped.includes("descricao")) issue("Mapeie Descrição do serviço.");
  if (v.competencia_origem === "coluna" && !mapped.includes("competencia")) issue("Mapeie Competência (mês).");
  if (!v.regras.colunas.includes(v.coluna_identificador)) issue("Escolha uma coluna identificadora existente.");
  if (new Set(v.regras.colunas).size !== v.regras.colunas.length || Object.keys(v.mapeamento).length !== v.regras.colunas.length || v.regras.colunas.some(c => !Object.hasOwn(v.mapeamento, c))) issue("O mapeamento deve conter todas as colunas da planilha.");
  for (const campo of Object.keys(campos).filter(c => c !== "ignorar")) if (mapped.filter(c => c === campo).length > 1) issue(`Use apenas uma coluna para ${campos[campo as Campo]}.`);
  if (v.regras.pendencia_se.ativo && (!v.regras.colunas.includes(v.regras.pendencia_se.coluna) || !v.regras.pendencia_se.contem.trim())) issue("Escolha a coluna e o texto da regra de pendência.");
});
export type LayoutForm = z.infer<typeof layoutSchema>;
export type Layout = Tables<"layouts">;
export type Prestador = Pick<Tables<"clientes">, "id" | "razao_social" | "cnpj" | "cod_municipio_ibge" | "uf" | "codigo_tributacao_nacional" | "descricao_modelo" | "aliquota_tributos_aproximada" | "iss_retido" | "regime" | "piscofins_cst" | "tp_ret_pis_cofins" | "destacar_ibscbs" | "ibscbs_cst" | "ibscbs_cclasstrib" | "ibscbs_cindop">;
export function layoutInicial(cliente_id: string, saved?: Layout): LayoutForm {
  const regras = z.object({ colunas: z.array(z.string()).optional(), descricao_origem: z.enum(["modelo", "coluna"]).optional(), pendencia_se: z.object({ ativo: z.boolean(), coluna: z.string(), contem: z.string() }).optional() }).safeParse(saved?.regras);
  const mapping = z.record(z.string(), z.enum(Object.keys(campos) as [Campo, ...Campo[]])).safeParse(saved?.mapeamento);
  const mapeamento = mapping.success ? mapping.data : {};
  const r = regras.success ? regras.data : {};
  return { cliente_id, aba: saved?.aba ?? null, linha_cabecalho: saved?.linha_cabecalho ?? 1, mapeamento,
    competencia_origem: saved?.competencia_origem === "coluna" || saved?.competencia_origem === "arquivo" ? saved.competencia_origem : "lote",
    coluna_identificador: saved?.coluna_identificador ?? "", multiplas_por_identificador: saved?.multiplas_por_identificador ?? false,
    regras: { colunas: r.colunas ?? Object.keys(mapeamento), descricao_origem: r.descricao_origem ?? "modelo", pendencia_se: r.pendencia_se ?? { ativo: false, coluna: "", contem: "" } } };
}
export function extrairColunas(rows: string[][], linha: number) {
  const header = rows[linha - 1] ?? [];
  const used = new Set<string>();
  const colunas = Array.from({ length: header.length }, (_, i) => {
    const v = header[i] ?? "";
    const base = String(v).trim() || `Coluna ${i + 1}`;
    let name = base; let suffix = 2;
    while (used.has(name)) name = `${base} (${suffix++})`;
    used.add(name); return name;
  });
  return { colunas, exemplo: Object.fromEntries(colunas.map((c, i) => [c, String(rows[linha]?.[i] ?? "")])) };
}
export function mapearColunas(form: LayoutForm, colunas: string[]): LayoutForm {
  return { ...form, mapeamento: Object.fromEntries(colunas.map(c => [c, form.mapeamento[c] ?? "ignorar"])),
    coluna_identificador: colunas.includes(form.coluna_identificador) ? form.coluna_identificador : "",
    regras: { ...form.regras, colunas, pendencia_se: { ...form.regras.pendencia_se, coluna: colunas.includes(form.regras.pendencia_se.coluna) ? form.regras.pendencia_se.coluna : "" } } };
}
export function numeroBR(value: string) {
  const clean = value.replace(/R\$|\s/g, "");
  if (!clean) return null;
  const n = Number(clean.includes(",") ? clean.replace(/\./g, "").replace(",", ".") : clean);
  return Number.isFinite(n) ? n : null;
}
export function lerCompetencia(value: string): { mes: number; ano: number } | null {
  const text = value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const iso = /(?:^|\D)(20\d{2})[-_/](\d{1,2})(?:\D|$)/.exec(text);
  const br = /(?:^|\D)(\d{1,2})[\/_-](20\d{2})(?:\D|$)/.exec(text);
  const year = /20\d{2}/.exec(text)?.[0];
  const month = meses.findIndex(m => text.includes(m.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()));
  const mes = iso ? Number(iso[2]) : br ? Number(br[1]) : month + 1;
  const ano = Number(iso?.[1] ?? br?.[2] ?? year);
  return mes >= 1 && mes <= 12 && ano >= 2000 && ano <= 2099 ? { mes, ano } : null;
}