import { describe, expect, it } from "vitest";
import { lerTributacaoLote, resumoTributacao, tributacaoDeCliente, tributacaoDiferenteDoCadastro, tributacaoLoteSchema, tributacaoPadrao, tributacaoSchema } from "@/lib/emissor/tributacao";

const padrao = { ...tributacaoPadrao, ibscbs_cindop: "030101" };
describe("Padrão de tributação", () => {
  it("usa Simples sem incidência, sem retenção e IBS/CBS integral por padrão", () => {
    expect(tributacaoPadrao).toEqual({ piscofins_cst: "08", tp_ret_pis_cofins: "0", destacar_ibscbs: true, ibscbs_cst: "000", ibscbs_cclasstrib: "000001", ibscbs_cindop: "" });
  });
  it("exige cIndOp de seis dígitos nas situações 000 e 200 quando IBS/CBS é destacado", () => {
    for (const ibscbs_cst of ["000", "200"] as const) {
      expect(tributacaoSchema.safeParse({ ...padrao, ibscbs_cst, ibscbs_cclasstrib: ibscbs_cst === "000" ? "000001" : "000002", ibscbs_cindop: "" }).success).toBe(false);
      expect(tributacaoSchema.safeParse({ ...padrao, ibscbs_cst, ibscbs_cclasstrib: ibscbs_cst === "000" ? "000001" : "000002", ibscbs_cindop: "12345" }).success).toBe(false);
      expect(tributacaoSchema.safeParse({ ...padrao, ibscbs_cst, ibscbs_cclasstrib: ibscbs_cst === "000" ? "000001" : "000002", ibscbs_cindop: "100301" }).success).toBe(true);
    }
  });
  it("permite cIndOp vazio na imunidade e quando IBS/CBS não é destacado", () => {
    expect(tributacaoSchema.parse({ ...padrao, ibscbs_cst: "410", ibscbs_cclasstrib: "410001", ibscbs_cindop: "" }).ibscbs_cindop).toBeNull();
    expect(tributacaoSchema.parse({ ...padrao, destacar_ibscbs: false, ibscbs_cindop: "" }).ibscbs_cindop).toBeNull();
  });
  it("exige cClassTrib com seis dígitos e 000001 na tributação integral", () => {
    expect(tributacaoSchema.safeParse({ ...padrao, ibscbs_cst: "200", ibscbs_cclasstrib: "12345" }).success).toBe(false);
    expect(tributacaoSchema.safeParse({ ...padrao, ibscbs_cclasstrib: "000002" }).success).toBe(false);
  });
  it("aceita somente os CSTs e tipos de retenção oferecidos", () => {
    expect(tributacaoSchema.safeParse({ ...padrao, piscofins_cst: "02" }).success).toBe(false);
    expect(tributacaoSchema.safeParse({ ...padrao, tp_ret_pis_cofins: "1" }).success).toBe(false);
  });
});
describe("Tributação do lote", () => {
  it("monta o resumo com o código e o nome curto do local de prestação", () => {
    expect(resumoTributacao({ ...padrao, iss_retido: false })).toBe("PIS/COFINS sem incidência · não retidos · IBS/CBS integral (030101 - presencial na empresa) · ISS não retido");
  });
  it("mostra também códigos personalizados e o local na imunidade", () => {
    expect(resumoTributacao({ ...padrao, ibscbs_cindop: "999999" })).toContain("IBS/CBS integral (999999)");
    expect(resumoTributacao({ ...padrao, ibscbs_cst: "410", ibscbs_cclasstrib: "410001", ibscbs_cindop: "100302" })).toContain("IBS/CBS imunidade e não incidência (100302 - serviços fora do Brasil)");
  });
  it("herda todos os campos do cadastro e mantém cIndOp editável", () => {
    expect(tributacaoDeCliente({ ...padrao, iss_retido: true })).toEqual({ ...padrao, iss_retido: true });
  });
  it("identifica alteração de qualquer escolha em relação ao cadastro", () => {
    const cliente = { ...padrao, iss_retido: false };
    expect(tributacaoDiferenteDoCadastro(cliente, cliente)).toBe(false);
    expect(tributacaoDiferenteDoCadastro({ ...cliente, piscofins_cst: "06" }, cliente)).toBe(true);
    expect(tributacaoDiferenteDoCadastro({ ...cliente, iss_retido: true }, cliente)).toBe(true);
  });
  it("serializa os sete campos com booleanos e cIndOp nulo quando opcional", () => {
    const parsed = tributacaoLoteSchema.parse({ ...padrao, ibscbs_cst: "410", ibscbs_cclasstrib: "410001", ibscbs_cindop: "", iss_retido: false });
    expect(parsed).toEqual({ piscofins_cst: "08", tp_ret_pis_cofins: "0", destacar_ibscbs: true, ibscbs_cst: "410", ibscbs_cclasstrib: "410001", ibscbs_cindop: null, iss_retido: false });
    expect(lerTributacaoLote(parsed)).toEqual(parsed);
    expect(lerTributacaoLote({ piscofins_cst: "08" })).toBeNull();
  });
});
