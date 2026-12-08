import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { DadosPainel } from "@/lib/emissor/dashboard";

// Read in pages: PostgREST's default row cap must never truncate fiscal totals.
async function readPages<T>(read: (start: number, end: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const rows: T[] = [];
  for (let start = 0; ; start += 500) {
    const result = await read(start, start + 499);
    if (result.error) throw new Error("Não foi possível consultar os dados do painel. Tente novamente.");
    const page = result.data ?? [];
    rows.push(...page);
    if (page.length < 500) return rows;
  }
}
export const getDashboard = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ inicio: z.iso.datetime(), fim: z.iso.datetime() }).refine(v => new Date(v.fim).getTime() > new Date(v.inicio).getTime(), "Período inválido"))
  .handler(async ({ context, data }): Promise<DadosPainel> => {
    const db = context.supabase;
    const [clientes, notas, aguardando, recentes, certificados, vencimentos] = await Promise.all([
      readPages((a, b) => db.from("clientes").select("id,razao_social,ativo").eq("ativo", true).order("id").range(a, b)),
      readPages((a, b) => db.from("notas").select("id,status,processado_em,valor,ambiente").eq("status", "emitida").gte("processado_em", data.inicio).lt("processado_em", data.fim).order("id").range(a, b)),
      readPages((a, b) => db.from("lotes").select("id,cliente_id,status,validas,emitidas,pendencias,valor_total,ambiente,competencia,criado_em,clientes(razao_social)").eq("status", "aguardando_aprovacao").order("id").range(a, b)),
      db.from("lotes").select("id,cliente_id,status,validas,emitidas,pendencias,valor_total,ambiente,competencia,criado_em,clientes(razao_social)").order("criado_em", { ascending: false }).order("id").limit(10),
      readPages((a, b) => db.from("v_certificados").select("id,cliente_id").order("id").range(a, b)),
      readPages((a, b) => db.from("v_certificados_vencendo").select("id,cliente_id,razao_social,situacao,dias_para_vencer").order("id").range(a, b)),
    ]);
    if (recentes.error) throw new Error("Não foi possível consultar os últimos lotes. Tente novamente.");
    const lotes = Array.from(new Map([...aguardando, ...(recentes.data ?? [])].map(l => [l.id, l])).values()).map(l => ({
      id: l.id, cliente_id: l.cliente_id, razao_social: l.clientes?.razao_social ?? "Cliente não disponível",
      status: l.status, validas: l.validas ?? 0, emitidas: l.emitidas,
      pendencias: l.pendencias ?? 0, valor_total: l.valor_total ?? 0,
      ambiente: l.ambiente, competencia: l.competencia ?? "—", criado_em: l.criado_em,
    }));
    return {
      clientes,
      notas: notas.map(n => ({ status: n.status, processado_em: n.processado_em, valor: n.valor ?? 0, ambiente: n.ambiente })),
      lotes,
      certificados: certificados.flatMap(c => c.cliente_id ? [{ cliente_id: c.cliente_id }] : []),
      vencimentos: vencimentos.flatMap(c => c.cliente_id ? [{ cliente_id: c.cliente_id, razao_social: c.razao_social ?? "Cliente não disponível", situacao: c.situacao ?? "", dias_para_vencer: c.dias_para_vencer ?? 0 }] : []),
    };
  });
