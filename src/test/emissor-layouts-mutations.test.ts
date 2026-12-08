import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ZodType } from "zod";
import { layoutValido } from "./emissor-layouts-fixture";
const { db } = vi.hoisted(() => ({ db: { from: vi.fn() } }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => {
  let schema: ZodType | undefined;
  const builder = { middleware: () => builder, inputValidator: (v: ZodType) => { schema = v; return builder; }, handler: (handler: (arg: { context: { supabase: typeof db }; data: unknown }) => Promise<unknown>) => async (arg: { data?: unknown } = {}) => handler({ context: { supabase: db }, data: schema ? schema.parse(arg.data) : arg.data }) }; return builder;
} }));
import { saveLayout, getLayouts } from "@/lib/emissor/layouts.functions";
function query(data: unknown, error: unknown = null) {
  const chain = { select: vi.fn(() => chain), eq: vi.fn(() => chain), order: vi.fn(() => chain), upsert: vi.fn(() => chain), range: vi.fn(async () => ({ data, error })), maybeSingle: vi.fn(async () => ({ data, error })), single: vi.fn(async () => ({ data, error })) }; return chain;
}
beforeEach(() => vi.clearAllMocks());
describe("Gravação autenticada de layout existente", () => {
  it("faz upsert por cliente_id e grava somente configuração, sem exemplos", async () => {
    const form = layoutValido(); const write = query({ id: "layout" }); db.from.mockReturnValueOnce(query({ id: form.cliente_id })).mockReturnValueOnce(write);
    await saveLayout({ data: form }); expect(db.from).toHaveBeenNthCalledWith(2, "layouts"); expect(write.upsert).toHaveBeenCalledWith(form, { onConflict: "cliente_id" }); expect(Object.keys(form.regras)).toEqual(["colunas", "descricao_origem", "pendencia_se"]);
  });
  it("recusa salvar para cliente inativo ou inacessível", async () => { db.from.mockReturnValueOnce(query(null)); await expect(saveLayout({ data: layoutValido() })).rejects.toThrow("cliente ativo"); expect(db.from).toHaveBeenCalledTimes(1); });
  it("revalida mapeamento antes de qualquer gravação", async () => { const form = layoutValido(); form.mapeamento["CPF"] = "ignorar"; await expect(saveLayout({ data: form })).rejects.toThrow(); expect(db.from).not.toHaveBeenCalled(); });
  it("lista somente clientes ativos e pagina layouts", async () => { const clients = query([]); const layouts = query([]); db.from.mockReturnValueOnce(clients).mockReturnValueOnce(layouts); await getLayouts(); expect(clients.eq).toHaveBeenCalledWith("ativo", true); expect(layouts.range).toHaveBeenCalledWith(0, 499); });
});