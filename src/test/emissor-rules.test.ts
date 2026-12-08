import { describe, expect, it } from "vitest";
import { indicadores, clientesSemCertificado, ultimosLotes, type DadosPainel, type LotePainel } from "@/lib/emissor/dashboard";
import { documento, moeda, competencia } from "@/lib/emissor/format";
const lote = (id: string, status: string, overrides: Partial<LotePainel> = {}): LotePainel => ({ id, status, cliente_id: "c1", razao_social: "Empresa", validas: 10, emitidas: 3, pendencias: 2, valor_total: 100, ambiente: "homologacao", competencia: "2026-12-01", criado_em: "2026-12-01T12:00:00Z", ...overrides });
const dados: DadosPainel = {
  clientes: [{ id: "c1", razao_social: "Ativo", ativo: true }, { id: "c2", razao_social: "Inativo", ativo: false }, { id: "c3", razao_social: "Sem certificado", ativo: true }],
  notas: [
    { status: "emitida", processado_em: "2026-12-05T12:00:00Z", valor: 100, ambiente: "producao" },
    { status: "emitida", processado_em: "2026-12-06T12:00:00Z", valor: 25, ambiente: "homologacao" },
    { status: "rejeitada", processado_em: "2026-12-06T12:00:00Z", valor: 999, ambiente: "producao" },
    { status: "emitida", processado_em: "2026-11-10T12:00:00Z", valor: 999, ambiente: "producao" },
    { status: "emitida", processado_em: null, valor: 999, ambiente: "producao" },
    { status: "emitida", processado_em: "2027-01-10T12:00:00Z", valor: 999, ambiente: "producao" },
  ],
  lotes: [lote("l1", "aguardando_aprovacao"), lote("l2", "aguardando_aprovacao", { validas: 20, valor_total: 200, pendencias: 5 }), lote("l3", "concluido", { pendencias: 99 })],
  certificados: [{ cliente_id: "c1" }], vencimentos: [],
};
const resultado = () => indicadores(dados, new Date(2026, 11, 8));
describe("Regras dos indicadores", () => {
  it("conta apenas clientes com ativo true", () => expect(resultado().clientesAtivos).toBe(2));
  it("conta somente emitidas com processamento no mês atual", () => expect(resultado().notasEmitidas).toBe(2));
  it("separa o valor emitido em produção e homologação", () => { expect(resultado().producao).toBe(100); expect(resultado().homologacao).toBe(25); });
  it("conta somente lotes aguardando_aprovacao", () => expect(resultado().aguardando).toBe(2));
  it("soma validas e valor_total dos lotes aguardando aprovação", () => { expect(resultado().notasAguardando).toBe(30); expect(resultado().valorAguardando).toBe(300); });
  it("soma pendências somente dos lotes aguardando aprovação", () => expect(resultado().pendencias).toBe(7));
  it("alerta só para cliente ativo sem linha de certificado na view", () => expect(clientesSemCertificado(dados).map(c => c.id)).toEqual(["c3"]));
  it("limita aos dez lotes mais recentes sem alterar a lista original", () => {
    const lotes = Array.from({ length: 12 }, (_, i) => lote(String(i), "concluido", { criado_em: `2026-12-${String(i + 1).padStart(2, "0")}T12:00:00Z` }));
    expect(ultimosLotes(lotes).map(l => l.id)).toEqual(["11", "10", "9", "8", "7", "6", "5", "4", "3", "2"]);
    expect(lotes[0]?.id).toBe("0");
  });
});
describe("Formatos brasileiros", () => {
  it("formata CPF e CNPJ apenas para exibição", () => { expect(documento("12345678909")).toBe("123.456.789-09"); expect(documento("12345678000190")).toBe("12.345.678/0001-90"); });
  it("formata moeda com milhar e duas casas decimais", () => expect(moeda(1234.56).replace(/\s/g, " ")).toBe("R$ 1.234,56"));
  it("mostra competência em MM/AAAA", () => expect(competencia("2026-12-01")).toBe("12/2026"));
});
