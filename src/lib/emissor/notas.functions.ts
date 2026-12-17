import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { descricaoCertificado, descricaoLote, inicioPeriodo, linhasAlteracao } from "./auditoria";
import { termoBusca } from "./notas";
async function pages<T>(read: (a: number, b: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const all: T[] = [];
  for (let a = 0; ; a += 500) { const r = await read(a, a + 499); if (r.error) throw new Error("Não foi possível consultar os dados."); const rows = r.data ?? []; all.push(...rows); if (rows.length < 500) return all; }
}
export const notasFiltro = z.object({ cliente: z.string().max(40).default("todos"), competencia: z.string().max(10).default("todas"), ambiente: z.string().max(20).default("producao"), situacao: z.string().max(20).default("emitida"), q: z.string().max(100).default(""), page: z.number().int().min(1).max(100000).default(1) });
export const getNotas = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(notasFiltro.extend({ todas: z.boolean().default(false) })).handler(async ({ context, data }) => {
  const db = context.supabase;
  const [clientes, comps] = await Promise.all([
    pages((a, b) => db.from("clientes").select("id,razao_social").order("razao_social").order("id").range(a, b)),
    pages((a, b) => db.from("notas").select("competencia").not("competencia", "is", null).in("status", ["emitida", "rejeitada"]).order("competencia", { ascending: false }).order("id").range(a, b)),
  ]);
  const q = termoBusca(data.q); const dig = q.replace(/\D/g, "");
  const rows = await pages((a, b) => {
    let s = db.from("notas").select("id,numero_nfse,processado_em,competencia,cliente_id,tomador_nome,tomador_documento,valor,status,chave_acesso,pdf_path,xml_path,ambiente")
      .in("status", data.situacao === "todas" ? ["emitida", "rejeitada"] : [data.situacao === "rejeitada" ? "rejeitada" : "emitida"]);
    if (data.ambiente !== "todos") s = s.eq("ambiente", data.ambiente === "homologacao" ? "homologacao" : "producao");
    if (data.cliente !== "todos" && z.uuid().safeParse(data.cliente).success) s = s.eq("cliente_id", data.cliente);
    if (/^\d{4}-\d{2}$/.test(data.competencia)) s = s.like("competencia", `${data.competencia}%`);
    if (q) s = s.or([`tomador_nome.ilike.%${q}%`, ...(dig ? [`tomador_documento.ilike.%${dig}%`, `chave_acesso.ilike.%${dig}%`] : [])].join(","));
    return s.order("processado_em", { ascending: false, nullsFirst: false }).order("id").range(a, b);
  });
  const nomes = new Map(clientes.map(c => [c.id, c.razao_social]));
  const all = rows.map(r => ({ ...r, cliente_nome: nomes.get(r.cliente_id) ?? "—" }));
  const soma = Math.round(all.reduce((t, r) => t + (r.valor ?? 0), 0) * 100) / 100;
  return { notas: data.todas ? all : all.slice((data.page - 1) * 50, data.page * 50), total: all.length, soma, clientes, competencias: [...new Set(comps.map(c => (c.competencia ?? "").slice(0, 7)).filter(Boolean))] };
});
export const assinarArquivoNota = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(z.object({ id: z.uuid(), tipo: z.enum(["pdf", "xml"]) })).handler(async ({ context, data }) => {
  const r = await context.supabase.from("notas").select("pdf_path,xml_path").eq("id", data.id).single();
  const path = data.tipo === "pdf" ? r.data?.pdf_path : r.data?.xml_path;
  if (r.error || !path) throw new Error("Arquivo não disponível para esta nota.");
  const s = await context.supabase.storage.from("notas").createSignedUrl(path, 120);
  if (s.error || !s.data) throw new Error("Não foi possível abrir o arquivo. Tente novamente.");
  return { url: s.data.signedUrl };
});
export const auditoriaFiltro = z.object({ periodo: z.string().max(10).default("30d"), cliente: z.string().max(40).default("todos"), tipo: z.string().max(20).default("todos"), page: z.number().int().min(1).max(100000).default(1) });
export const getAuditoria = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(auditoriaFiltro).handler(async ({ context, data }) => {
  const db = context.supabase;
  const clientes = await pages((a, b) => db.from("clientes").select("id,razao_social").order("razao_social").order("id").range(a, b));
  let s = db.from("auditoria").select("id,quando,tabela,acao,cliente_id,descricao,alteracoes", { count: "exact" });
  const inicio = inicioPeriodo(data.periodo, new Date()); if (inicio) s = s.gte("quando", inicio);
  if (data.cliente !== "todos" && z.uuid().safeParse(data.cliente).success) s = s.eq("cliente_id", data.cliente);
  if (["clientes", "certificados", "layouts", "lotes"].includes(data.tipo)) s = s.eq("tabela", data.tipo); else s = s.in("tabela", ["clientes", "certificados", "layouts", "lotes"]);
  const r = await s.order("quando", { ascending: false }).order("id", { ascending: false }).range((data.page - 1) * 50, data.page * 50 - 1);
  if (r.error) throw new Error("Não foi possível consultar o registro de alterações.");
  const nomes = new Map(clientes.map(c => [c.id, c.razao_social]));
  const ativos = (r.data ?? []).some(e => e.tabela === "certificados") ? await pages((a, b) => db.from("v_certificados").select("cliente_id,criado_em").eq("ativo", true).order("id").range(a, b)) : [];
  const certAtivos = ativos.filter((c): c is { cliente_id: string; criado_em: string } => !!c.cliente_id && !!c.criado_em);
  return { eventos: (r.data ?? []).map(({ alteracoes, ...e }) => ({ ...e, descricao: descricaoLote({ ...e, descricao: descricaoCertificado(e, alteracoes, certAtivos) }), linhas: linhasAlteracao(e.acao, alteracoes), cliente_nome: e.cliente_id ? nomes.get(e.cliente_id) ?? "—" : "—" })), total: r.count ?? 0, clientes };
});
