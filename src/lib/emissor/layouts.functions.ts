import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { layoutSchema } from "./layouts";
export const getLayouts = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const clientes = []; const layouts = [];
  for (let offset = 0; ; offset += 500) {
    const result = await context.supabase.from("clientes").select("id,razao_social,cnpj,cod_municipio_ibge,uf,codigo_tributacao_nacional,descricao_modelo,aliquota_tributos_aproximada,iss_retido,regime,piscofins_cst,tp_ret_pis_cofins,destacar_ibscbs,ibscbs_cst,ibscbs_cclasstrib,ibscbs_cindop").eq("ativo", true).order("razao_social").order("id").range(offset, offset + 499);
    if (result.error) throw new Error("Não foi possível consultar os clientes ativos.");
    clientes.push(...(result.data ?? [])); if ((result.data?.length ?? 0) < 500) break;
  }
  for (let offset = 0; ; offset += 500) {
    const result = await context.supabase.from("layouts").select("id,cliente_id,nome,aba,linha_cabecalho,mapeamento,regras,competencia_origem,coluna_identificador,multiplas_por_identificador,criado_em,atualizado_em").order("id").range(offset, offset + 499);
    if (result.error) throw new Error("Não foi possível consultar os layouts salvos.");
    layouts.push(...(result.data ?? [])); if ((result.data?.length ?? 0) < 500) break;
  }
  return { clientes, layouts };
});
export const saveLayout = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(layoutSchema).handler(async ({ context, data }) => {
  const cliente = await context.supabase.from("clientes").select("id").eq("id", data.cliente_id).eq("ativo", true).maybeSingle();
  if (cliente.error || !cliente.data) throw new Error("Selecione um cliente ativo com acesso permitido.");
  const result = await context.supabase.from("layouts").upsert(data, { onConflict: "cliente_id" }).select("id").single();
  if (result.error || !result.data) throw new Error("Não foi possível salvar o layout. Tente novamente.");
  return { id: result.data.id };
});