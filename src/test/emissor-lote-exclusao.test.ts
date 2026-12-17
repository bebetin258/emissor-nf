import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ZodType } from "zod";
import { erroNotasEnviadas, mostrarExclusaoDetalhe, statusPermiteExcluirLote } from "@/lib/emissor/lotes";
import { descricaoLote } from "@/lib/emissor/auditoria";
const { db } = vi.hoisted(() => ({ db: { from: vi.fn(), storage: { from: vi.fn() } } }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => {
  let schema: ZodType | undefined;
  const builder = { middleware: () => builder, inputValidator: (s: ZodType) => { schema = s; return builder; }, handler: (fn: (arg: { context: { supabase: typeof db }; data: unknown }) => Promise<unknown>) => (arg: { data?: unknown } = {}) => fn({ context: { supabase: db }, data: schema ? schema.parse(arg.data) : arg.data }) };
  return builder;
} }));
import { excluirLote } from "@/lib/emissor/lotes.functions";
const id = "bc9bdf80-03a3-4be5-9d14-69e1d8e55566";
function query(data: unknown, count: number | null = 0, error: unknown = null) {
  const result = { data, error, count };
  const chain = { select: vi.fn(() => chain), eq: vi.fn(() => chain), in: vi.fn(() => chain), delete: vi.fn(() => chain), maybeSingle: vi.fn(async () => result), then: (resolve: (r: typeof result) => unknown) => Promise.resolve(result).then(resolve) };
  return chain;
}
beforeEach(() => { vi.clearAllMocks(); db.from.mockReset(); db.storage.from.mockReset(); });
function setup(status = "na_fila", count = 0, removed: unknown[] = [{ id }]) {
  const write = query(removed); const notes = query(null, count); const shared = query(null);
  db.from.mockReturnValueOnce(query({ id, status, arquivo_path: "cliente/planilha.xlsx" })).mockReturnValueOnce(notes).mockReturnValueOnce(write).mockReturnValueOnce(shared);
  const remove = vi.fn(async () => ({ error: null })); db.storage.from.mockReturnValue({ remove });
  return { write, notes, shared, remove };
}
describe("exclusão segura do lote", () => {
  it.each(["validando", "aguardando_aprovacao", "na_fila", "erro"])("permite %s e remove apenas a planilha após o lote", async status => {
    const { write, notes, remove } = setup(status);
    await expect(excluirLote({ data: { id } })).resolves.toEqual({ id });
    expect(write.in).toHaveBeenCalledWith("status", ["validando", "aguardando_aprovacao", "na_fila", "erro"]);
    expect(notes.in).toHaveBeenCalledWith("status", ["emitida", "enviando", "incerta"]);
    expect(remove).toHaveBeenCalledWith(["cliente/planilha.xlsx"]);
    expect(db.storage.from).toHaveBeenCalledWith("planilhas");
  });
  it.each(["concluido", "emitindo"])("recusa %s", async status => {
    const { write, remove } = setup(status);
    await expect(excluirLote({ data: { id } })).rejects.toThrow("situação atual");
    expect(write.delete).not.toHaveBeenCalled(); expect(remove).not.toHaveBeenCalled();
    expect(statusPermiteExcluirLote(status)).toBe(false);
  });
  it("recusa nota emitida, enviando ou incerta sem apagar nada", async () => {
    const { write, remove } = setup("erro", 1);
    await expect(excluirLote({ data: { id } })).rejects.toThrow(erroNotasEnviadas);
    expect(write.delete).not.toHaveBeenCalled(); expect(remove).not.toHaveBeenCalled();
  });
  it("informa lote ausente", async () => {
    db.from.mockReturnValueOnce(query(null));
    await expect(excluirLote({ data: { id } })).rejects.toThrow("Lote não encontrado");
  });
  it("protege contra serviço que muda o status antes do delete", async () => {
    const { remove } = setup("na_fila", 0, []);
    await expect(excluirLote({ data: { id } })).rejects.toThrow("O lote mudou de situação"); expect(remove).not.toHaveBeenCalled();
  });
  it("não converte falha na remoção do arquivo em falha do lote", async () => {
    const { remove } = setup(); remove.mockRejectedValueOnce(new Error("storage"));
    await expect(excluirLote({ data: { id } })).resolves.toEqual({ id });
  });
  it("preserva original compartilhado com outro lote de amostra/produção", async () => {
    const { remove } = setup(); db.from.mockReset();
    db.from.mockReturnValueOnce(query({ id, status: "erro", arquivo_path: "cliente/original.xlsx" })).mockReturnValueOnce(query(null)).mockReturnValueOnce(query([{ id }])).mockReturnValueOnce(query(null, 1));
    await excluirLote({ data: { id } }); expect(remove).not.toHaveBeenCalled();
  });
  it("não apaga quando não consegue conferir as notas", async () => {
    setup(); db.from.mockReset(); db.from.mockReturnValueOnce(query({ id, status: "erro" })).mockReturnValueOnce(query(null, null, new Error("query")));
    await expect(excluirLote({ data: { id } })).rejects.toThrow("verificar as notas"); expect(db.from).toHaveBeenCalledTimes(2);
  });
});
describe("visibilidade e histórico", () => {
  it("só mostra exclusão na fila antes de processar qualquer nota", () => {
    expect(mostrarExclusaoDetalhe("na_fila", [{ status: "na_fila", processado_em: null }])).toBe(true);
    for (const status of ["emitida", "enviando", "incerta", "rejeitada"]) expect(mostrarExclusaoDetalhe("na_fila", [{ status, processado_em: null }])).toBe(false);
    expect(mostrarExclusaoDetalhe("na_fila", [{ status: "na_fila", processado_em: "2026-12-17" }])).toBe(false);
    expect(mostrarExclusaoDetalhe("erro", [])).toBe(true);
    expect(mostrarExclusaoDetalhe("aguardando_aprovacao", [])).toBe(true);
  });
  it("mantém descrição gravada após Lote excluído e não muda outros eventos", () => {
    expect(descricaoLote({ tabela: "lotes", acao: "exclusao", descricao: "Lote de Empresa" })).toBe("Lote excluído · Lote de Empresa");
    expect(descricaoLote({ tabela: "lotes", acao: "alteracao", descricao: "Aprovado" })).toBe("Aprovado");
  });
});
