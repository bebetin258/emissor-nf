import { describe, expect, it } from "vitest";
import { clienteSchema, defaults, cnpjValido, exemploDescricao, podeLiberar, situacaoCertificado, tributacaoAlterada, type Certificado, type LoteTeste } from "@/lib/emissor/clientes";
const valid = { ...defaults, uf: "SP", cnpj: "11.222.333/0001-81", razao_social: "Empresa Teste", cod_municipio_ibge: "3550308", codigo_tributacao_nacional: "01.01.01" };
const certificado: Certificado = { id: "cert", cliente_id: "cliente", ativo: true, cnpj_titular: "11222333000181", titular_nome: "Empresa", valido_de: "2026-01-01", valido_ate: "2027-01-01", dias_para_vencer: 31, situacao: "valido", criado_em: "2026-01-01", razao_social: "Empresa" };
const teste: LoteTeste = { id: "lote", ambiente: "homologacao", status: "concluido", emitidas: 1, concluido_em: "2026-12-08T12:00:00Z" };
describe("Cadastro de clientes", () => {
  it("valida os dígitos verificadores do CNPJ", () => { expect(cnpjValido("11.222.333/0001-81")).toBe(true); expect(cnpjValido("11222333000182")).toBe(false); expect(cnpjValido("11111111111111")).toBe(false); });
  it("grava somente dígitos no CNPJ", () => expect(clienteSchema.parse(valid).cnpj).toBe("11222333000181"));
  it("exige razão social", () => expect(clienteSchema.safeParse({ ...valid, razao_social: " " }).success).toBe(false));
  it("exige uma UF informada sem presumir a localização do cliente", () => { expect(defaults.uf).toBe(""); expect(clienteSchema.safeParse({ ...valid, uf: "" }).success).toBe(false); expect(clienteSchema.safeParse({ ...valid, uf: "XX" }).success).toBe(false); });
  it("exige município IBGE com sete dígitos", () => { expect(clienteSchema.parse(valid).cod_municipio_ibge).toBe(3550308); expect(clienteSchema.safeParse({ ...valid, cod_municipio_ibge: "355030" }).success).toBe(false); expect(clienteSchema.safeParse({ ...valid, cod_municipio_ibge: "0000000" }).success).toBe(false); });
  it("exige código nacional 00.00.00", () => { expect(clienteSchema.safeParse({ ...valid, codigo_tributacao_nacional: "010101" }).success).toBe(false); expect(clienteSchema.parse(valid).codigo_tributacao_nacional).toBe("01.01.01"); });
  it("permite código municipal opcional", () => expect(clienteSchema.parse(valid).codigo_tributacao_municipal).toBeNull());
  it("grava somente os nove dígitos do NBS", () => { expect(clienteSchema.parse({ ...valid, codigo_nbs: "1.0101.10.00" }).codigo_nbs).toBe("101011000"); expect(clienteSchema.safeParse({ ...valid, codigo_nbs: "12345678" }).success).toBe(false); });
  it("grava ISS retido como booleano", () => expect(clienteSchema.parse({ ...valid, iss_retido: true }).iss_retido).toBe(true));
  it("soma as alíquotas federal, estadual e municipal", () => expect(clienteSchema.parse({ ...valid, aliquota_federal: "4,5", aliquota_estadual: "1,2", aliquota_municipal: "2,3" }).aliquota_tributos_aproximada).toBe(8));
  it("rejeita alíquotas negativas ou acima de 100", () => { expect(clienteSchema.safeParse({ ...valid, aliquota_federal: "-1" }).success).toBe(false); expect(clienteSchema.safeParse({ ...valid, aliquota_municipal: "101" }).success).toBe(false); });
  it("respeita o limite existente no banco de 100% para a soma de tributos", () => { expect(clienteSchema.safeParse({ ...valid, aliquota_federal: "40", aliquota_estadual: "40", aliquota_municipal: "30" }).success).toBe(false); expect(clienteSchema.parse({ ...valid, aliquota_federal: "40", aliquota_estadual: "40", aliquota_municipal: "20" }).aliquota_tributos_aproximada).toBe(100); });
  it("aceita série de 1 a 49999 e rejeita a faixa 70000–79999", () => { for (const serie_dps of ["1", "49999"]) expect(clienteSchema.safeParse({ ...valid, serie_dps }).success).toBe(true); for (const serie_dps of ["0", "50000", "70000", "79999"]) expect(clienteSchema.safeParse({ ...valid, serie_dps }).success).toBe(false); });
  it("exige próximo número da DPS inteiro positivo", () => { expect(clienteSchema.safeParse({ ...valid, proximo_numero_dps: "0" }).success).toBe(false); expect(clienteSchema.safeParse({ ...valid, proximo_numero_dps: "1.5" }).success).toBe(false); expect(clienteSchema.parse({ ...valid, proximo_numero_dps: "2" }).proximo_numero_dps).toBe(2); });
  it("monta exemplo com R$ 1.000 e o mês atual por extenso", () => expect(exemploDescricao("{mes}/{ano}{aluno} · {valor_tributos} · {aliquota}", 8, new Date(2026, 11, 8))).toBe("Dezembro/2026 - Aluno: NOME · 80,00 · 8 - Serviço: SERVIÇO"));
  for (const [key, value] of [["regime", "normal"], ["codigo_tributacao_nacional", "02.02.02"], ["codigo_tributacao_municipal", "novo"], ["codigo_nbs", "123456789"]] as const) {
    it(`detecta mudança de ${key} para retornar à homologação`, () => { const previous = clienteSchema.parse(valid); expect(tributacaoAlterada(previous, clienteSchema.parse({ ...valid, [key]: value }))).toBe(true); });
  }
  it("não retorna à homologação quando só muda endereço", () => { const previous = clienteSchema.parse(valid); expect(tributacaoAlterada(previous, clienteSchema.parse({ ...valid, logradouro: "Outro endereço" }))).toBe(false); });
});
describe("Certificados e liberação", () => {
  it("permite liberação somente com os três requisitos", () => expect(podeLiberar(certificado, teste, true)).toBe(true));
  it("impede liberação sem certificado validado", () => { expect(podeLiberar(null, teste, true)).toBe(false); expect(podeLiberar({ ...certificado, situacao: "vencido" }, teste, true)).toBe(false); expect(podeLiberar({ ...certificado, ativo: false }, teste, true)).toBe(false); });
  it("impede liberação sem lote homologado concluído com emitidas > 0", () => { expect(podeLiberar(certificado, null, true)).toBe(false); expect(podeLiberar(certificado, { ...teste, ambiente: "producao" }, true)).toBe(false); expect(podeLiberar(certificado, { ...teste, status: "emitindo" }, true)).toBe(false); expect(podeLiberar(certificado, { ...teste, emitidas: 0 }, true)).toBe(false); });
  it("impede liberação sem conferência manual dos PDFs", () => expect(podeLiberar(certificado, teste, false)).toBe(false));
  it("filtra certificados de zero a 30 dias como vencendo", () => { expect(situacaoCertificado({ ...certificado, dias_para_vencer: 30 })).toBe("vencendo"); expect(situacaoCertificado({ ...certificado, dias_para_vencer: 0 })).toBe("vencendo"); expect(situacaoCertificado(certificado)).toBe("valido"); });
  it("filtra vencidos e não cadastrados", () => { expect(situacaoCertificado({ ...certificado, dias_para_vencer: -1 })).toBe("vencido"); expect(situacaoCertificado(null)).toBe("ausente"); });
});