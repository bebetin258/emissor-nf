import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ZodType } from "zod";
import { tributacaoLoteSchema, tributacaoPadrao } from "@/lib/emissor/tributacao";

const { db } = vi.hoisted(() => ({ db: { from: vi.fn(), storage: { from: vi.fn() } } }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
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
import { criarLote, getAmostraProducao, reprocessarLote, validarLote } from "@/lib/emissor/lotes.functions";

function query(data: unknown, error: unknown = null) {
  const result = { data, error };
  const chain = {
    select: vi.fn(() => chain), eq: vi.fn(() => chain), in: vi.fn(() => chain), is: vi.fn(() => chain),
    order: vi.fn(() => chain), limit: vi.fn(() => chain), range: vi.fn(() => chain),
    insert: vi.fn(() => chain), update: vi.fn((_value: Record<string, unknown>) => chain), delete: vi.fn(() => chain),
    single: vi.fn(async () => result), maybeSingle: vi.fn(async () => result),
    then: (resolve: (value: typeof result) => unknown) => Promise.resolve(result).then(resolve),
  };
  return chain;
}
const clienteId = "bc9bdf80-03a3-4be5-9d14-69e1d8e55566";
const loteId = "d2a26fa4-6f07-4f65-bda3-46a02a640ec2";
const notaId = "b70e1947-e037-42e5-b1f0-077a0c312e54";
const revisao = "2026-12-17T12:00:00+00:00";
const tributacao = tributacaoLoteSchema.parse({ ...tributacaoPadrao, ibscbs_cindop: "030101", iss_retido: false });
const cliente = { id: clienteId, razao_social: "Empresa", cnpj: "11222333000181", ativo: true, status_emissao: "producao" };
const layout = {
  id: "layout", cliente_id: clienteId, nome: "Layout", aba: null, linha_cabecalho: 1,
  mapeamento: { Documento: "cpf_cnpj_tomador", Nome: "nome_tomador", Valor: "valor", Identificador: "ignorar" },
  regras: { colunas: ["Documento", "Nome", "Valor", "Identificador"], descricao_origem: "modelo", pendencia_se: { ativo: false, coluna: "", contem: "" } },
  competencia_origem: "lote", coluna_identificador: "Identificador", multiplas_por_identificador: false,
  criado_em: revisao, atualizado_em: revisao,
};
const linhas = [{ linha_planilha: 2, celulas: { Documento: "52998224725", Nome: "Tomador", Valor: 100, Identificador: "1" } }];
const dados = {
  cliente_id: clienteId, layout_revisao: revisao, ambiente: "producao" as const, amostra: false,
  tributacao, competencia_tela: "12/2026", arquivo_nome: "notas.xlsx", linhas,
};
const amostra = {
  id: loteId, cliente_id: clienteId, arquivo_nome: "notas.xlsx", arquivo_path: `${clienteId}/2026-12/notas.xlsx`,
  competencia: "2026-12", ambiente: "homologacao", amostra: true, tributacao, status: "concluido",
  total_linhas: 3, validas: 3, pendencias: 0, emitidas: 3, rejeitadas: 0, valor_total: 300,
  relatorio_path: null, planilha_resultado_path: null, zip_path: null, mensagem: null,
  aprovado_em: revisao, iniciado_em: revisao, concluido_em: revisao, criado_em: revisao,
};
function configQueries() {
  const certificado = { ativo: true, cnpj_titular: cliente.cnpj, valido_ate: "2099-12-31", situacao: "valido" };
  return [query(cliente), query(layout), query(certificado)];
}
beforeEach(() => {
  vi.clearAllMocks(); db.from.mockReset(); db.storage.from.mockReset();
  db.storage.from.mockReturnValue({
    list: vi.fn(async () => ({ data: [{ name: "notas.xlsx" }], error: null })),
    createSignedUrl: vi.fn(async () => ({ data: { signedUrl: "https://arquivo.invalid/assinado" }, error: null })),
  });
});

describe("Tributação persistida no lote", () => {
  it("grava os sete campos validados ao criar um lote", async () => {
    const created = query({ id: loteId }); const notes = query(null); const done = query({ id: loteId });
    db.from.mockReturnValueOnce(configQueries()[0]).mockReturnValueOnce(configQueries()[1]).mockReturnValueOnce(configQueries()[2])
      .mockReturnValueOnce(query([])).mockReturnValueOnce(created).mockReturnValueOnce(notes).mockReturnValueOnce(done);
    await expect(criarLote({ data: { ...dados, arquivo_path: amostra.arquivo_path } })).resolves.toEqual({ id: loteId });
    expect(created.insert).toHaveBeenCalledWith(expect.objectContaining({ tributacao }));
    expect(notes.insert).toHaveBeenCalledOnce();
  });
  it("ignora uma tributação diferente enviada pelo navegador e preserva a da amostra", async () => {
    const alterada = { ...tributacao, piscofins_cst: "06" as const, iss_retido: true };
    db.from.mockReturnValueOnce(configQueries()[0]).mockReturnValueOnce(configQueries()[1]).mockReturnValueOnce(configQueries()[2])
      .mockReturnValueOnce(query(amostra)).mockReturnValueOnce(query([]));
    const result = await validarLote({ data: { ...dados, tributacao: alterada, origem_amostra: loteId } });
    expect(result.tributacao).toEqual(tributacao);
    expect(result.tributacao).not.toEqual(alterada);
  });
  it("devolve a tributação original ao reler a amostra para produção", async () => {
    db.from.mockReturnValueOnce(query(amostra)).mockReturnValueOnce(configQueries()[0]).mockReturnValueOnce(configQueries()[1]).mockReturnValueOnce(configQueries()[2]);
    const result = await getAmostraProducao({ data: { id: loteId } });
    expect(result.tributacao).toEqual(tributacao);
    expect(result.url).toBe("https://arquivo.invalid/assinado");
  });
  it("reprocessa rejeitadas sem recalcular nem sobrescrever a tributação", async () => {
    const original = { ...amostra, ambiente: "producao", amostra: false, status: "concluido", rejeitadas: 1 };
    const lock = query({ id: loteId }); const rejected = query(null); const reopened = query({ id: loteId });
    db.from.mockReturnValueOnce(query(original)).mockReturnValueOnce(configQueries()[0]).mockReturnValueOnce(configQueries()[1]).mockReturnValueOnce(configQueries()[2])
      .mockReturnValueOnce(query([{ id: notaId }])).mockReturnValueOnce(lock).mockReturnValueOnce(rejected).mockReturnValueOnce(reopened);
    await expect(reprocessarLote({ data: { id: loteId } })).resolves.toEqual({ id: loteId });
    for (const write of [lock, reopened]) {
      const payload = write.update.mock.calls[0]?.[0] ?? {};
      expect(payload).not.toHaveProperty("tributacao");
    }
    expect(rejected.update).toHaveBeenCalledWith({ status: "na_fila", mensagem: null });
  });
});
