import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { layoutInicial, layoutSchema } from "./layouts";
import { ambienteLote, amostraAprovada, certificadoPodeEmitir, erroNotasEnviadas, linhaSchema, podeAprovar, resumoLinhas, statusExclusaoLote, statusNotaEnviada, statusPermiteExcluirLote, validarLinhas } from "./lotes";
import { lerTributacaoLote, tributacaoLoteSchema } from "./tributacao";
type DB = SupabaseClient<Database>;
const idSchema = z.object({ id: z.uuid() });
const loteColumns = "id,cliente_id,arquivo_nome,arquivo_path,competencia,ambiente,amostra,tributacao,status,total_linhas,validas,pendencias,emitidas,rejeitadas,valor_total,relatorio_path,planilha_resultado_path,zip_path,mensagem,aprovado_em,iniciado_em,concluido_em,criado_em" as const;
const notaColumns = "id,lote_id,cliente_id,ambiente,linha_planilha,id_externo,competencia,tomador_documento,tomador_nome,valor,dados,status,serie,numero_dps,id_dps,numero_nfse,chave_acesso,mensagem,xml_path,pdf_path,tentativas,processado_em,criado_em" as const;
async function pages<T>(read: (a: number, b: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const all: T[] = [];
  for (let a = 0; ; a += 500) { const r = await read(a, a + 499); if (r.error) throw new Error("Não foi possível consultar os lotes e as notas."); const rows = r.data ?? []; all.push(...rows); if (rows.length < 500) return all; }
}
async function config(db: DB, id: string) {
  const [c, l, cert] = await Promise.all([
    db.from("clientes").select("id,razao_social,cnpj,ativo,status_emissao").eq("id", id).single(),
    db.from("layouts").select("id,cliente_id,nome,aba,linha_cabecalho,mapeamento,regras,competencia_origem,coluna_identificador,multiplas_por_identificador,criado_em,atualizado_em").eq("cliente_id", id).maybeSingle(),
    db.from("v_certificados").select("cliente_id,ativo,cnpj_titular,valido_ate,situacao").eq("cliente_id", id).eq("ativo", true).order("criado_em", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (c.error || !c.data?.ativo) throw new Error("Cliente inativo, não encontrado ou sem acesso.");
  if (l.error || !l.data) throw new Error("Configure o layout da planilha deste cliente antes.");
  if (cert.error) throw new Error("Não foi possível verificar o certificado.");
  const parsed = layoutSchema.safeParse(layoutInicial(id, l.data));
  if (!parsed.success) throw new Error("O layout está incompleto. Confira o mapeamento antes de enviar a planilha.");
  return { cliente: c.data, layout: parsed.data, revisao: l.data.atualizado_em, certificado: certificadoPodeEmitir(cert.data, c.data.cnpj, new Date().toISOString().slice(0, 10)) };
}
async function loteById(db: DB, id: string) {
  const r = await db.from("lotes").select(loteColumns).eq("id", id).single();
  if (r.error || !r.data) throw new Error("Lote não encontrado ou sem acesso."); return r.data;
}
async function emitidas(db: DB, cliente: string, ambiente: string, ids: string[]) {
  const found = new Set<string>(); const unique = [...new Set(ids)];
  for (let i = 0; i < unique.length; i += 100) {
    const rows = await pages((a, b) => db.from("notas").select("id,id_externo").eq("cliente_id", cliente).eq("ambiente", ambiente).eq("status", "emitida").in("id_externo", unique.slice(i, i + 100)).order("id").range(a, b));
    for (const r of rows) found.add(r.id_externo);
  }
  return found;
}
export const getLotes = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const [lotes, clientes] = await Promise.all([
    pages((a, b) => context.supabase.from("lotes").select(`${loteColumns},clientes(razao_social)`).order("criado_em", { ascending: false }).order("id").range(a, b)),
    pages((a, b) => context.supabase.from("clientes").select("id,razao_social").order("razao_social").order("id").range(a, b)),
  ]); return { lotes, clientes };
});
export const getLote = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(idSchema).handler(async ({ context, data }) => {
  const lote = await loteById(context.supabase, data.id);
  const [notas, cliente, cert] = await Promise.all([
    pages((a, b) => context.supabase.from("notas").select(notaColumns).eq("lote_id", lote.id).order("linha_planilha").order("id").range(a, b)),
    context.supabase.from("clientes").select("id,razao_social,cnpj,ativo,status_emissao").eq("id", lote.cliente_id).single(),
    context.supabase.from("v_certificados").select("ativo,cnpj_titular,valido_ate,situacao").eq("cliente_id", lote.cliente_id).eq("ativo", true).order("criado_em", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (cliente.error || !cliente.data || cert.error) throw new Error("Não foi possível consultar o cliente e o certificado.");
  return { lote, notas, cliente: cliente.data, certificadoValido: certificadoPodeEmitir(cert.data, cliente.data.cnpj, new Date().toISOString().slice(0, 10)) };
});
export const getNovoLote = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const db = context.supabase;
  const [clientes, layouts, certificados] = await Promise.all([
    pages((a, b) => db.from("clientes").select("id,razao_social,cnpj,status_emissao,iss_retido,piscofins_cst,tp_ret_pis_cofins,destacar_ibscbs,ibscbs_cst,ibscbs_cclasstrib,ibscbs_cindop").eq("ativo", true).order("razao_social").order("id").range(a, b)),
    pages((a, b) => db.from("layouts").select("id,cliente_id,nome,aba,linha_cabecalho,mapeamento,regras,competencia_origem,coluna_identificador,multiplas_por_identificador,criado_em,atualizado_em").order("id").range(a, b)),
    pages((a, b) => db.from("v_certificados").select("id,cliente_id,ativo,cnpj_titular,valido_ate,situacao,criado_em").eq("ativo", true).order("criado_em", { ascending: false }).order("id").range(a, b)),
  ]); return { clientes, layouts, certificados };
});
const prepararSchema = z.object({ cliente_id: z.uuid(), layout_revisao: z.string(), ambiente: z.enum(["homologacao", "producao"]), amostra: z.boolean(), tributacao: tributacaoLoteSchema, competencia_tela: z.string(), arquivo_nome: z.string().min(1).max(255), linhas: z.array(linhaSchema).min(1), origem_amostra: z.uuid().optional() });
async function preparar(db: DB, data: z.infer<typeof prepararSchema>) {
  const c = await config(db, data.cliente_id);
  if (c.revisao !== data.layout_revisao) throw new Error("O layout mudou. Recarregue e valide novamente a planilha.");
  if (ambienteLote(c.cliente.status_emissao, data.amostra) !== data.ambiente || (data.amostra && c.cliente.status_emissao !== "producao")) throw new Error("A liberação do cliente mudou. Recarregue antes de preparar o lote.");
  let tributacao = data.tributacao;
  if (data.origem_amostra) {
    const source = await loteById(db, data.origem_amostra);
    if (!amostraAprovada(source) || source.cliente_id !== data.cliente_id || data.amostra || data.ambiente !== "producao" || source.arquivo_nome !== data.arquivo_nome) throw new Error("A amostra não foi aprovada ou não pertence a este cliente.");
    const original = lerTributacaoLote(source.tributacao);
    if (!original) throw new Error("A amostra não possui uma tributação válida registrada.");
    tributacao = original;
  }
  const preliminar = validarLinhas(data.linhas, c.layout, data.competencia_tela, data.arquivo_nome);
  const existentes = await emitidas(db, data.cliente_id, data.ambiente, preliminar.filter(r => r.status === "na_fila").map(r => r.id_externo));
  return { linhas: validarLinhas(data.linhas, c.layout, data.competencia_tela, data.arquivo_nome, existentes), certificado: c.certificado, tributacao };
}
export const validarLote = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(prepararSchema).handler(async ({ context, data }) => preparar(context.supabase, data));
export const criarLote = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(prepararSchema.extend({ arquivo_path: z.string().min(1) })).handler(async ({ context, data }) => {
  const db = context.supabase; const prepared = await preparar(db, data); const resumo = resumoLinhas(prepared.linhas, data.amostra);
  if (!data.arquivo_path.startsWith(`${data.cliente_id}/`) || data.arquivo_path.includes("..")) throw new Error("Caminho de planilha inválido.");
  const slash = data.arquivo_path.lastIndexOf("/"); const name = data.arquivo_path.slice(slash + 1);
  const arquivo = await db.storage.from("planilhas").list(data.arquivo_path.slice(0, slash), { search: name, limit: 100 });
  if (arquivo.error || !arquivo.data?.some(f => f.name === name)) throw new Error("Envie a planilha original antes de criar o lote.");
  if (data.origem_amostra) { const source = await loteById(db, data.origem_amostra); if (source.arquivo_path !== data.arquivo_path) throw new Error("A planilha não corresponde à amostra aprovada."); }
  const comps = [...new Set(prepared.linhas.map(r => r.competencia).filter((c): c is string => Boolean(c)))];
  const created = await db.from("lotes").insert({ cliente_id: data.cliente_id, arquivo_nome: data.arquivo_nome, arquivo_path: data.arquivo_path, competencia: comps.length === 1 ? comps[0] ?? null : null,
    ambiente: data.ambiente, amostra: data.amostra, tributacao: prepared.tributacao, status: "validando", total_linhas: resumo.total_linhas, validas: resumo.validas, pendencias: resumo.pendencias, valor_total: resumo.valor_total }).select("id").single();
  if (created.error || !created.data) throw new Error("Não foi possível criar o lote. Nenhuma emissão foi autorizada.");
  const id = created.data.id;
  try {
    for (let i = 0; i < resumo.notas.length; i += 500) {
      const r = await db.from("notas").insert(resumo.notas.slice(i, i + 500).map(n => ({ ...n, lote_id: id, cliente_id: data.cliente_id, ambiente: data.ambiente })));
      if (r.error) throw new Error("Não foi possível gravar todas as notas.");
    }
    const done = await db.from("lotes").update({ status: "aguardando_aprovacao" }).eq("id", id).eq("status", "validando").select("id").single();
    if (done.error) throw new Error("Não foi possível concluir a prévia.");
  } catch {
    const cleanup = await db.from("lotes").delete().eq("id", id).eq("status", "validando");
    if (cleanup.error) throw new Error("A preparação falhou e o lote incompleto permanece na lista, sem aprovação. Confira-o antes de enviar novamente.");
    throw new Error("A preparação falhou; o lote foi removido e nenhuma emissão foi autorizada. Tente novamente.");
  }
  return { id };
});
export const excluirPrevia = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(idSchema).handler(async ({ context, data }) => {
  const lote = await loteById(context.supabase, data.id);
  if (!["aguardando_aprovacao", "validando"].includes(lote.status) || lote.aprovado_em) throw new Error("Só é possível excluir um lote ainda não aprovado.");
  const r = await context.supabase.from("lotes").delete().eq("id", lote.id).eq("status", lote.status).is("aprovado_em", null).select("id").single();
  if (r.error) throw new Error("O lote mudou ou não pôde ser excluído. Recarregue a página.");
  return { arquivo_path: lote.arquivo_path };
});
export const excluirLote = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(idSchema).handler(async ({ context, data }) => {
  const db = context.supabase;
  const found = await db.from("lotes").select("id,status,arquivo_path").eq("id", data.id).maybeSingle();
  if (found.error) throw new Error("Não foi possível consultar o lote.");
  if (!found.data) throw new Error("Lote não encontrado");
  const lote = found.data;
  const notas = await db.from("notas").select("id", { count: "exact", head: true }).eq("lote_id", lote.id).in("status", statusNotaEnviada);
  if (notas.error || notas.count === null) throw new Error("Não foi possível verificar as notas do lote.");
  if (notas.count > 0) throw new Error(erroNotasEnviadas);
  if (!statusPermiteExcluirLote(lote.status)) throw new Error("Este lote não pode ser excluído na situação atual.");
  const removed = await db.from("lotes").delete().eq("id", lote.id).in("status", statusExclusaoLote).select("id");
  if (removed.error) throw new Error("Não foi possível excluir o lote. Tente novamente.");
  if (!removed.data?.length) throw new Error("O lote mudou de situação (o serviço de emissão pode ter começado). Atualize a página.");
  // Original spreadsheets can also belong to a sample-to-production batch.
  // Never remove a file still referenced by another batch.
  try {
    const shared = await db.from("lotes").select("id", { count: "exact", head: true }).eq("arquivo_path", lote.arquivo_path);
    if (!shared.error && shared.count === 0) await db.storage.from("planilhas").remove([lote.arquivo_path]);
  } catch { /* The batch deletion succeeded; file cleanup is best effort. */ }
  return { id: lote.id };
});
export const aprovarLote = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(idSchema.extend({ confirmacao: z.string(), validas: z.number().int().nonnegative() })).handler(async ({ context, data }) => {
  const db = context.supabase; const lote = await loteById(db, data.id); const c = await config(db, lote.cliente_id);
  if (!podeAprovar(lote, c.cliente.status_emissao, c.certificado, data.confirmacao) || !c.cliente.ativo) throw new Error("A emissão exige certificado válido, notas prontas e, em produção, cliente liberado e confirmação EMITIR.");
  if (data.validas !== lote.validas) throw new Error("A quantidade de notas mudou. Recarregue e confira a prévia.");
  const notas = await pages((a, b) => db.from("notas").select("id,id_externo,valor").eq("lote_id", lote.id).eq("status", "na_fila").order("id").range(a, b));
  const repetidas = await emitidas(db, lote.cliente_id, lote.ambiente, notas.map(n => n.id_externo));
  if (repetidas.size) {
    for (let i = 0; i < notas.length; i += 500) {
      const ids = notas.slice(i, i + 500).filter(n => repetidas.has(n.id_externo)).map(n => n.id);
      if (ids.length) { const result = await db.from("notas").update({ status: "ja_emitida", mensagem: "Nota já emitida neste ambiente." }).in("id", ids).eq("lote_id", lote.id).eq("status", "na_fila"); if (result.error) throw new Error("Não foi possível atualizar as notas já emitidas."); }
    }
    const prontas = notas.filter(n => !repetidas.has(n.id_externo));
    const r = await db.from("lotes").update({ validas: prontas.length, valor_total: prontas.reduce((s, n) => s + (n.valor ?? 0), 0) }).eq("id", lote.id).eq("status", "aguardando_aprovacao");
    if (r.error) throw new Error("Não foi possível atualizar a prévia.");
    throw new Error("Algumas notas já foram emitidas desde a validação. Confira a prévia atualizada antes de confirmar.");
  }
  if (!notas.length || notas.length !== lote.validas) throw new Error("O lote está incompleto. Recarregue e confira as notas.");
  const r = await db.from("lotes").update({ status: "na_fila", aprovado_em: new Date().toISOString() }).eq("id", lote.id).eq("status", "aguardando_aprovacao").select("id").single();
  if (r.error) throw new Error("O lote mudou ou não pôde ser aprovado."); return { id: lote.id };
});
export const reprocessarLote = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(idSchema).handler(async ({ context, data }) => {
  const db = context.supabase; const lote = await loteById(db, data.id); const c = await config(db, lote.cliente_id);
  if (!["concluido", "erro"].includes(lote.status) || !c.certificado || (lote.ambiente === "producao" && c.cliente.status_emissao !== "producao")) throw new Error("Só é possível reprocessar um lote encerrado, com certificado válido e cliente liberado para o ambiente.");
  const rejeitadas = await pages((a, b) => db.from("notas").select("id").eq("lote_id", lote.id).eq("status", "rejeitada").order("id").range(a, b));
  if (!rejeitadas.length) throw new Error("Não há notas rejeitadas para reprocessar.");
  const locked = await db.from("lotes").update({ status: "validando" }).eq("id", lote.id).eq("status", lote.status).select("id").single();
  if (locked.error) throw new Error("O lote mudou. Recarregue antes de reprocessar.");
  try {
    for (let i = 0; i < rejeitadas.length; i += 500) {
      const r = await db.from("notas").update({ status: "na_fila", mensagem: null }).eq("lote_id", lote.id).eq("status", "rejeitada").in("id", rejeitadas.slice(i, i + 500).map(n => n.id));
      if (r.error) throw new Error("Falha ao preparar rejeitadas.");
    }
    const r = await db.from("lotes").update({ status: "na_fila", rejeitadas: 0, mensagem: null, concluido_em: null }).eq("id", lote.id).eq("status", "validando").select("id").single();
    if (r.error) throw new Error("Falha ao reabrir o lote.");
  } catch { await db.from("lotes").update({ status: "erro", mensagem: "O reprocessamento não foi concluído. Confira as notas antes de tentar novamente." }).eq("id", lote.id).eq("status", "validando"); throw new Error("Não foi possível reprocessar todas as rejeitadas. Confira o lote."); }
  return { id: lote.id };
});
export const arquivoLote = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(idSchema.extend({ arquivo: z.enum(["relatorio_path", "planilha_resultado_path", "zip_path", "original"]) })).handler(async ({ context, data }) => {
  const lote = await loteById(context.supabase, data.id);
  const path = data.arquivo === "original" ? lote.arquivo_path : lote[data.arquivo];
  if (!path) throw new Error("Arquivo ainda não disponível.");
  const r = await context.supabase.storage.from(data.arquivo === "original" ? "planilhas" : "notas").createSignedUrl(path, 300, { download: true });
  if (r.error || !r.data) throw new Error("Não foi possível abrir o arquivo."); return { url: r.data.signedUrl };
});
export const getAmostraProducao = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(idSchema).handler(async ({ context, data }) => {
  const lote = await loteById(context.supabase, data.id);
  const c = await config(context.supabase, lote.cliente_id);
  if (!amostraAprovada(lote) || c.cliente.status_emissao !== "producao") throw new Error("A amostra precisa estar concluída sem rejeições e o cliente liberado para produção.");
  const tributacao = lerTributacaoLote(lote.tributacao);
  if (!tributacao) throw new Error("A amostra não possui uma tributação válida registrada.");
  const signed = await context.supabase.storage.from("planilhas").createSignedUrl(lote.arquivo_path, 300);
  if (signed.error || !signed.data) throw new Error("Não foi possível reler a planilha da amostra.");
  return { layout: c.layout, revisao: c.revisao, tributacao, url: signed.data.signedUrl };
});