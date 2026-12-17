import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ZodType } from "zod";
import { defaults } from "@/lib/emissor/clientes";

const { db } = vi.hoisted(() => ({ db: { from: vi.fn() } }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
// Exercise the real mutation handlers and validators, without an invented auth session.
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let schema: ZodType | undefined;
    const builder = {
      middleware: () => builder,
      inputValidator: (value: ZodType) => { schema = value; return builder; },
      handler: (handler: (arg: { context: { supabase: typeof db }; data: unknown }) => Promise<unknown>) => (arg: { data?: unknown } = {}) => handler({ context: { supabase: db }, data: schema ? schema.parse(arg.data) : arg.data }),
    };
    return builder;
  },
}));
import { saveCliente, setProducao } from "@/lib/emissor/clientes.functions";

function query(data: unknown, error: unknown = null) {
  const chain = {
    select: vi.fn(() => chain), eq: vi.fn(() => chain), gt: vi.fn(() => chain), order: vi.fn(() => chain), limit: vi.fn(() => chain),
    update: vi.fn(() => chain), insert: vi.fn(() => chain),
    single: vi.fn(async () => ({ data, error })), maybeSingle: vi.fn(async () => ({ data, error })),
  };
  return chain;
}
const id = "bc9bdf80-03a3-4be5-9d14-69e1d8e55566";
const revision = "2026-12-08T12:00:00+00:00";
const form = { ...defaults, uf: "SP", cnpj: "11222333000181", razao_social: "Empresa", cod_municipio_ibge: "3550308", codigo_tributacao_nacional: "01.01.01", ibscbs_cindop: "030101" };
const current = { regime: "simples_nacional", codigo_tributacao_nacional: "01.01.01", codigo_tributacao_municipal: null, codigo_nbs: null, piscofins_cst: "08", tp_ret_pis_cofins: "0", destacar_ibscbs: true, ibscbs_cst: "000", ibscbs_cclasstrib: "000001", ibscbs_cindop: "030101", status_emissao: "producao", atualizado_em: revision };
beforeEach(() => vi.clearAllMocks());
describe("Mutações de clientes no servidor", () => {
  it("cria cliente exclusivamente em homologação e sem data de liberação", async () => {
    const write = query({ id }); db.from.mockReturnValueOnce(write);
    await saveCliente({ data: { form } });
    expect(write.insert).toHaveBeenCalledWith(expect.objectContaining({ status_emissao: "homologacao", liberado_em: null }));
  });
  it("recusa tributação alterada em produção sem confirmação", async () => {
    db.from.mockReturnValueOnce(query(current));
    await expect(saveCliente({ data: { id, atualizado_em: revision, form: { ...form, regime: "normal" } } })).rejects.toThrow("Confirme o retorno");
    expect(db.from).toHaveBeenCalledTimes(1);
  });
  it("salva tributação alterada junto com retorno à homologação e liberação nula", async () => {
    const write = query({ id }); db.from.mockReturnValueOnce(query(current)).mockReturnValueOnce(write);
    await saveCliente({ data: { id, atualizado_em: revision, form: { ...form, regime: "normal" }, confirmarHomologacao: true } });
    expect(write.update).toHaveBeenCalledWith(expect.objectContaining({ regime: "normal", status_emissao: "homologacao", liberado_em: null }));
  });
  it("recusa alterações baseadas em uma versão antiga do cadastro", async () => {
    db.from.mockReturnValueOnce(query({ ...current, atualizado_em: "2026-12-08T13:00:00+00:00" }));
    await expect(saveCliente({ data: { id, atualizado_em: revision, form } })).rejects.toThrow("O cadastro mudou");
    expect(db.from).toHaveBeenCalledTimes(1);
  });
  it("não libera sem certificado mesmo quando o navegador afirma que PDFs foram conferidos", async () => {
    db.from.mockReturnValueOnce(query(current)).mockReturnValueOnce(query(null)).mockReturnValueOnce(query({ ambiente: "homologacao", status: "concluido", emitidas: 3 }));
    await expect(setProducao({ data: { id, producao: true, pdfsConferidos: true } })).rejects.toThrow("A liberação exige");
    expect(db.from).toHaveBeenCalledTimes(3);
  });
  it("revalida certificado e lote e grava a data de liberação no servidor", async () => {
    const write = query({ id });
    db.from.mockReturnValueOnce(query(current)).mockReturnValueOnce(query({ ativo: true, situacao: "valido" })).mockReturnValueOnce(query({ ambiente: "homologacao", status: "concluido", emitidas: 3 })).mockReturnValueOnce(write);
    await setProducao({ data: { id, producao: true, pdfsConferidos: true } });
    expect(write.update).toHaveBeenCalledWith({ status_emissao: "producao", liberado_em: expect.stringMatching(/^202\d-\d{2}-\d{2}T/) });
    expect(write.eq).toHaveBeenCalledWith("atualizado_em", revision);
  });
  it("retorno à homologação apaga a data de liberação", async () => {
    const write = query({ id }); db.from.mockReturnValueOnce(query(current)).mockReturnValueOnce(write);
    await setProducao({ data: { id, producao: false } });
    expect(write.update).toHaveBeenCalledWith({ status_emissao: "homologacao", liberado_em: null });
  });
});