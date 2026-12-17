import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { clienteSchema, podeLiberar, tributacaoAlterada } from "./clientes";

async function pages<T>(read: (a: number, b: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const rows: T[] = [];
  for (let a = 0; ; a += 500) {
    const result = await read(a, a + 499);
    if (result.error) throw new Error("Não foi possível consultar os clientes e seus certificados. Tente novamente.");
    const page = result.data ?? []; rows.push(...page);
    if (page.length < 500) return rows;
  }
}
const certificadoColumns = "id,cliente_id,ativo,cnpj_titular,titular_nome,valido_de,valido_ate,dias_para_vencer,situacao,criado_em,razao_social" as const;
export const getClientes = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const db = context.supabase;
  const [clientes, certificados, layouts] = await Promise.all([
    pages((a, b) => db.from("clientes").select("id,razao_social,cnpj,cod_municipio_ibge,uf,regime,codigo_tributacao_nacional,codigo_tributacao_municipal,status_emissao").order("razao_social").order("id").range(a, b)),
    pages((a, b) => db.from("v_certificados").select(certificadoColumns).eq("ativo", true).order("criado_em", { ascending: false }).order("id").range(a, b)),
    pages((a, b) => db.from("layouts").select("id,cliente_id").order("id").range(a, b)),
  ]);
  return { clientes, certificados, layouts };
});
export const getCliente = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(z.object({ id: z.uuid() })).handler(async ({ context, data }) => {
  const db = context.supabase;
  const [cliente, certificado, teste] = await Promise.all([
    db.from("clientes").select("id,cnpj,razao_social,inscricao_municipal,cep,logradouro,numero,bairro,cod_municipio_ibge,uf,email,telefone,regime,codigo_tributacao_nacional,codigo_tributacao_municipal,codigo_nbs,iss_retido,piscofins_cst,tp_ret_pis_cofins,destacar_ibscbs,ibscbs_cst,ibscbs_cclasstrib,ibscbs_cindop,aliquota_federal,aliquota_estadual,aliquota_municipal,aliquota_tributos_aproximada,descricao_modelo,serie_dps,proximo_numero_dps,status_emissao,liberado_em,ativo,criado_em,atualizado_em,usar_leiaute_nt009").eq("id", data.id).single(),
    db.from("v_certificados").select(certificadoColumns).eq("cliente_id", data.id).eq("ativo", true).order("criado_em", { ascending: false }).limit(1).maybeSingle(),
    db.from("lotes").select("id,ambiente,status,emitidas,concluido_em").eq("cliente_id", data.id).eq("ambiente", "homologacao").eq("status", "concluido").gt("emitidas", 0).order("concluido_em", { ascending: false, nullsFirst: false }).limit(1).maybeSingle(),
  ]);
  if (cliente.error || !cliente.data) throw new Error("Cliente não encontrado ou sem acesso.");
  if (certificado.error || teste.error) throw new Error("Não foi possível consultar o certificado e o lote de teste.");
  return { cliente: cliente.data, certificado: certificado.data, teste: teste.data };
});
export const saveCliente = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.uuid().optional(), atualizado_em: z.iso.datetime({ offset: true }).optional(), form: clienteSchema, confirmarHomologacao: z.boolean().default(false) }))
  .handler(async ({ context, data }) => {
    const db = context.supabase;
    let status: { status_emissao: string; liberado_em: string | null } | undefined;
    if (data.id) {
      const current = await db.from("clientes").select("regime,codigo_tributacao_nacional,codigo_tributacao_municipal,codigo_nbs,piscofins_cst,tp_ret_pis_cofins,destacar_ibscbs,ibscbs_cst,ibscbs_cclasstrib,ibscbs_cindop,status_emissao,atualizado_em").eq("id", data.id).single();
      if (current.error || !current.data) throw new Error("Cliente não encontrado ou sem acesso.");
      if (!data.atualizado_em || current.data.atualizado_em !== data.atualizado_em) throw new Error("O cadastro mudou. Recarregue a página antes de salvar.");
      if (current.data.status_emissao === "producao" && tributacaoAlterada(current.data, data.form)) {
        if (!data.confirmarHomologacao) throw new Error("Confirme o retorno à homologação para alterar a tributação.");
        status = { status_emissao: "homologacao", liberado_em: null };
      }
    }
    const result = data.id
      ? await db.from("clientes").update({ ...data.form, ...status }).eq("id", data.id).eq("atualizado_em", data.atualizado_em ?? "").select("id").single()
      : await db.from("clientes").insert({ ...data.form, status_emissao: "homologacao", liberado_em: null }).select("id").single();
    if (result.error || !result.data) {
      if (result.error?.code === "23505") throw new Error("Este CNPJ já está cadastrado.");
      throw new Error("Não foi possível salvar o cliente. Confira os dados e tente novamente; se o cadastro mudou, recarregue a página.");
    }
    return { id: result.data.id };
  });
export const setProducao = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(z.discriminatedUnion("producao", [z.object({ id: z.uuid(), producao: z.literal(true), pdfsConferidos: z.literal(true) }), z.object({ id: z.uuid(), producao: z.literal(false) })]))
  .handler(async ({ context, data }) => {
    const db = context.supabase;
    const current = await db.from("clientes").select("atualizado_em").eq("id", data.id).single();
    if (current.error || !current.data) throw new Error("Cliente não encontrado ou sem acesso.");
    if (data.producao) {
      const [cert, teste] = await Promise.all([
        db.from("v_certificados").select(certificadoColumns).eq("cliente_id", data.id).eq("ativo", true).order("criado_em", { ascending: false }).limit(1).maybeSingle(),
        db.from("lotes").select("id,ambiente,status,emitidas,concluido_em").eq("cliente_id", data.id).eq("ambiente", "homologacao").eq("status", "concluido").gt("emitidas", 0).limit(1).maybeSingle(),
      ]);
      if (cert.error || teste.error) throw new Error("Não foi possível verificar os requisitos da liberação.");
      if (!podeLiberar(cert.data, teste.data, data.pdfsConferidos)) throw new Error("A liberação exige certificado validado, lote concluído em homologação e PDFs conferidos.");
    }
    const result = await db.from("clientes").update({ status_emissao: data.producao ? "producao" : "homologacao", liberado_em: data.producao ? new Date().toISOString() : null }).eq("id", data.id).eq("atualizado_em", current.data.atualizado_em).select("id").single();
    if (result.error) throw new Error("Não foi possível alterar a liberação. Recarregue a página e tente novamente.");
    return { ok: true };
  });