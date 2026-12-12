import { describe, expect, it } from "vitest";
import { linhasAlteracao, inicioPeriodo } from "@/lib/emissor/auditoria";
import { chaveCurta, consultaPublica } from "@/lib/emissor/notas";
describe("registro de alterações", () => {
  it("lista campos com nomes amigáveis e valores formatados", () => {
    expect(linhasAlteracao("alteracao", { iss_retido: { de: false, para: true }, aliquota_federal: { de: 4.5, para: 5 }, status_emissao: { de: "homologacao", para: "producao" }, mapeamento: { de: { a: 1 }, para: { a: 2 } }, outro: { de: "x", para: "y" } }))
      .toEqual(["ISS retido: de Não para Sim", "Tributos aproximados federais: de 4,5% para 5%", "Status de emissão: de Homologação para Produção", "Colunas da planilha: alterado", "outro: de x para y"]);
  });
  it("não lista campos em inclusão ou exclusão", () => { expect(linhasAlteracao("inclusao", { razao_social: "X" })).toEqual([]); });
  it("período", () => { expect(inicioPeriodo("tudo", new Date())).toBeNull(); expect(inicioPeriodo("mes", new Date(2026, 11, 10))).toBe(new Date(2026, 11, 1).toISOString()); });
});
describe("notas", () => {
  it("consulta pública por ambiente", () => { expect(consultaPublica("producao")).toBe("https://www.nfse.gov.br/ConsultaPublica"); expect(consultaPublica("homologacao")).toBe("https://www.producaorestrita.nfse.gov.br/ConsultaPublica"); });
  it("chave curta", () => { expect(chaveCurta("1234567890123456789012")).toBe("12345678901234567…"); });
});
import { descricaoCertificado } from "@/lib/emissor/auditoria";
describe("certificado desativado", () => {
  const e = { tabela: "certificados", acao: "alteracao", quando: "2026-12-01T10:00:00Z", cliente_id: "c1", descricao: "Certificado alterado" };
  const alt = { ativo: { de: true, para: false } };
  it("vira removido sem outro ativo", () => expect(descricaoCertificado(e, alt, [])).toBe("Certificado removido"));
  it("vira substituído com ativo mais novo", () => expect(descricaoCertificado(e, alt, [{ cliente_id: "c1", criado_em: "2026-12-01T10:00:01Z" }])).toBe("Certificado substituído"));
  it("mantém outras alterações", () => expect(descricaoCertificado(e, { titular_nome: { de: "A", para: "B" } }, [])).toBe("Certificado alterado"));
});
