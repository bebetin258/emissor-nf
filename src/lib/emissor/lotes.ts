import { z } from "zod";
import type { Tables } from "@/integrations/supabase/types";
import { cnpjValido } from "./clientes";
import { lerCompetencia, numeroBR, type LayoutForm } from "./layouts";
export type Lote = Tables<"lotes">;
export type Nota = Tables<"notas">;
export type LoteCliente = Lote & { clientes: { razao_social: string } | null };
export const statusExclusaoLote = ["validando", "aguardando_aprovacao", "na_fila", "erro"];
export const statusNotaEnviada = ["emitida", "enviando", "incerta"];
export const erroNotasEnviadas = "Este lote tem notas já enviadas à Sefin e não pode ser excluído. Notas emitidas só podem ser canceladas pelo portal nacional da NFS-e.";
export function statusPermiteExcluirLote(status: string) { return statusExclusaoLote.includes(status); }
export function mostrarExclusaoDetalhe(status: string, notas: Pick<Nota, "status" | "processado_em">[]) {
  return statusPermiteExcluirLote(status) && (status !== "na_fila" || !notas.some(n => n.processado_em || ["emitida", "enviando", "incerta", "rejeitada"].includes(n.status)));
}
export const linhaSchema = z.object({ linha_planilha: z.number().int().positive(), celulas: z.record(z.string(), z.union([z.string(), z.number().finite(), z.boolean(), z.null()])) });
export type LinhaPlanilha = z.infer<typeof linhaSchema>;
export type LinhaValidada = {
  linha_planilha: number; id_externo: string; competencia: string | null; tomador_documento: string; tomador_nome: string;
  valor: number | null; mensagem: string | null; status: "pendencia" | "ja_emitida" | "na_fila";
  dados: { cpf_cnpj_tomador: string; nome_tomador: string; email_tomador: string; valor: number | null; descricao?: string; aluno: string; competencia: string | null; endereco_tomador: string; cep_tomador: string; municipio_tomador: string; servico: string };
};
export const semAcentos = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export function normalizarDocumento(value: string) {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";
  return digits.length <= 10 ? digits.padStart(11, "0") : digits.length >= 12 && digits.length <= 13 ? digits.padStart(14, "0") : digits;
}
export function documentoValido(value: string) {
  if (value.length === 14) return cnpjValido(value);
  if (!/^\d{11}$/.test(value) || /^(\d)\1{10}$/.test(value)) return false;
  for (const length of [9, 10]) {
    const sum = [...value.slice(0, length)].reduce((a, c, i) => a + Number(c) * (length + 1 - i), 0);
    const digit = (sum * 10) % 11 % 10;
    if (digit !== Number(value[length])) return false;
  }
  return true;
}
export function competenciaISO(value: string) {
  const c = lerCompetencia(value);
  return c ? `${c.ano}-${String(c.mes).padStart(2, "0")}` : null;
}
export function ambienteLote(status: string, amostra: boolean): "homologacao" | "producao" {
  return status === "producao" && !amostra ? "producao" : "homologacao";
}
export function validarLinhas(rows: LinhaPlanilha[], layout: LayoutForm, competenciaTela: string, arquivo: string, emitidas: ReadonlySet<string> = new Set()): LinhaValidada[] {
  const seen = new Set<string>(); const ordens = new Map<string, number>();
  return rows.filter(row => Object.values(row.celulas).some(v => v !== null && String(v).trim() !== "")).map(row => {
    const mapped = (key: string) => {
      const column = Object.keys(layout.mapeamento).find(c => layout.mapeamento[c] === key);
      return column ? row.celulas[column] ?? null : null;
    };
    const text = (key: string) => String(mapped(key) ?? "").trim();
    const doc = normalizarDocumento(text("cpf_cnpj_tomador")); const nome = text("nome_tomador");
    const rawValor = mapped("valor"); const valor = typeof rawValor === "number" ? rawValor : numeroBR(String(rawValor ?? ""));
    const comp = competenciaISO(layout.competencia_origem === "lote" ? competenciaTela : layout.competencia_origem === "arquivo" ? arquivo : text("competencia"));
    const rawId = String(row.celulas[layout.coluna_identificador] ?? "").trim();
    const identifier = layout.mapeamento[layout.coluna_identificador] === "cpf_cnpj_tomador" || /cpf|cnpj/i.test(layout.coluna_identificador) ? normalizarDocumento(rawId) : rawId;
    const base = `${identifier}-${comp?.replace("-", "") ?? "sem-competencia"}`;
    const ordem = (ordens.get(base) ?? 0) + 1; ordens.set(base, ordem);
    const id = `${base}${layout.multiplas_por_identificador ? `-${ordem}` : ""}`;
    const motivos: string[] = [];
    if (!doc) motivos.push("CPF/CNPJ vazio."); else if (!documentoValido(doc)) motivos.push("CPF/CNPJ com dígitos verificadores inválidos.");
    if (!nome) motivos.push("Nome do tomador vazio.");
    if (valor === null || valor <= 0) motivos.push("Valor vazio, zero ou negativo.");
    if (!comp) motivos.push("Competência não encontrada.");
    if (!identifier) motivos.push("Identificador da nota vazio.");
    const regra = layout.regras.pendencia_se;
    if (regra.ativo && regra.contem.trim() && semAcentos(String(row.celulas[regra.coluna] ?? "")).includes(semAcentos(regra.contem))) motivos.push(`Coluna ${regra.coluna} contém '${regra.contem}'.`);
    if (seen.has(id)) motivos.push("Identificador repetido no arquivo."); seen.add(id);
    const status = motivos.length ? "pendencia" : emitidas.has(id) ? "ja_emitida" : "na_fila";
    return { linha_planilha: row.linha_planilha, id_externo: id, competencia: comp, tomador_documento: doc, tomador_nome: nome, valor,
      mensagem: motivos.length ? motivos.join(" ") : status === "ja_emitida" ? "Nota já emitida neste ambiente." : null, status,
      dados: { cpf_cnpj_tomador: doc, nome_tomador: nome, email_tomador: text("email_tomador"), valor, ...(layout.regras.descricao_origem === "coluna" ? { descricao: text("descricao") } : {}), aluno: text("aluno"), competencia: comp, endereco_tomador: text("endereco_tomador"), cep_tomador: text("cep_tomador").replace(/\D/g, ""), municipio_tomador: text("municipio_tomador"), servico: text("servico") } };
  });
}
export function resumoLinhas(rows: LinhaValidada[], amostra: boolean) {
  const validas = rows.filter(r => r.status === "na_fila"); const selecionadas = amostra ? validas.slice(0, 3) : validas;
  const ids = new Set(selecionadas);
  return { total_linhas: rows.length, validas: selecionadas.length, pendencias: rows.filter(r => r.status === "pendencia").length,
    ja_emitidas: rows.filter(r => r.status === "ja_emitida").length, valor_total: Math.round(selecionadas.reduce((a, r) => a + (r.valor ?? 0), 0) * 100) / 100,
    notas: rows.filter(r => r.status !== "na_fila" || ids.has(r)) };
}
export const nomesStatusNota: Record<string, string> = { pendencia: "Pendência", na_fila: "Na fila", enviando: "Enviando", emitida: "Emitida", ja_emitida: "Já emitida", rejeitada: "Rejeitada", incerta: "Em conferência" };
export function progressoNotas(notas: Pick<Nota, "status">[]) {
  const emitidas = notas.filter(n => n.status === "emitida").length;
  const rejeitadas = notas.filter(n => n.status === "rejeitada").length;
  const naFila = notas.filter(n => n.status === "na_fila" || n.status === "enviando" || n.status === "incerta").length;
  const total = emitidas + rejeitadas + naFila;
  return { emitidas, rejeitadas, naFila, total, processadas: emitidas + rejeitadas, percentual: total ? (emitidas + rejeitadas) / total * 100 : 0 };
}
export function certificadoPodeEmitir(cert: { ativo: boolean | null; cnpj_titular: string | null; valido_ate: string | null; situacao: string | null } | null | undefined, cnpj: string, hoje: string) {
  return Boolean(cert?.ativo && cert.valido_ate && cert.valido_ate >= hoje && cert.situacao !== "vencido" && cert.cnpj_titular?.replace(/\D/g, "") === cnpj.replace(/\D/g, ""));
}
export function podeAprovar(lote: Pick<Lote, "status" | "ambiente" | "validas">, clienteStatus: string, certificado: boolean, confirmacao: string) {
  return lote.status === "aguardando_aprovacao" && (lote.validas ?? 0) > 0 && certificado && (lote.ambiente !== "producao" || (clienteStatus === "producao" && confirmacao === "EMITIR"));
}
export function amostraAprovada(lote: Pick<Lote, "amostra" | "ambiente" | "status" | "validas" | "emitidas" | "rejeitadas">) {
  return lote.amostra && lote.ambiente === "homologacao" && lote.status === "concluido" && (lote.validas ?? 0) > 0 && lote.emitidas === lote.validas && lote.rejeitadas === 0;
}export function enderecoNota(dados: unknown) {
  const d = dados && typeof dados === "object" ? dados as Record<string, unknown> : {};
  const t = (k: string) => typeof d[k] === "string" ? (d[k] as string).trim() : "";
  const cep = t("cep_tomador").replace(/\D/g, "");
  const partes = [t("endereco_tomador"), cep.length === 8 ? `${cep.slice(0, 5)}-${cep.slice(5)}` : cep, t("municipio_tomador")].filter(Boolean);
  return partes.length ? partes.join(" · ") : "—";
}
