import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { layoutInicial, layoutSchema, extrairColunas, lerCompetencia, mapearColunas, numeroBR } from "@/lib/emissor/layouts";
import { montarDescricao } from "@/lib/emissor/descricao";
import { previaNota } from "@/lib/emissor/layout-preview";
import { lerPlanilha, exemploDaAba } from "@/lib/emissor/planilha";
import { clienteLayout, exemploLayout, layoutValido } from "./emissor-layouts-fixture";
describe("Regras do layout", () => {
  for (const campo of ["cpf_cnpj_tomador", "nome_tomador", "valor"] as const) it(`impede salvar sem ${campo}`, () => {
    const form = layoutValido(); for (const c of Object.keys(form.mapeamento)) if (form.mapeamento[c] === campo) form.mapeamento[c] = "ignorar";
    expect(layoutSchema.safeParse(form).success).toBe(false);
  });
  it("exige coluna identificadora existente", () => { expect(layoutSchema.safeParse({ ...layoutValido(), coluna_identificador: "" }).success).toBe(false); expect(layoutSchema.safeParse({ ...layoutValido(), coluna_identificador: "Não existe" }).success).toBe(false); });
  it("grava todas as colunas, inclusive Não usar", () => { const form = layoutSchema.parse(layoutValido()); expect(form.mapeamento["Status"]).toBe("ignorar"); expect(Object.keys(form.mapeamento)).toEqual(form.regras.colunas); });
  it("exige descrição mapeada quando origem é coluna", () => { const f = layoutValido(); f.regras.descricao_origem = "coluna"; f.mapeamento["Descrição"] = "ignorar"; expect(layoutSchema.safeParse(f).success).toBe(false); });
  it("exige competência mapeada quando origem é coluna", () => { const f = layoutValido(); f.competencia_origem = "coluna"; f.mapeamento["Mês"] = "ignorar"; expect(layoutSchema.safeParse(f).success).toBe(false); });
  it("exige texto e coluna para pendência ativa", () => { const f = layoutValido(); f.regras.pendencia_se = { ativo: true, coluna: "Status", contem: "" }; expect(layoutSchema.safeParse(f).success).toBe(false); f.regras.pendencia_se.contem = "Cancelado"; expect(layoutSchema.parse(f).regras.pendencia_se).toEqual({ ativo: true, coluna: "Status", contem: "Cancelado" }); });
  it("não aceita exemplos com dados pessoais nas regras", () => { const f = layoutValido(); expect(layoutSchema.safeParse({ ...f, regras: { ...f.regras, exemplo: exemploLayout } }).success).toBe(false); });
  it("não permite omitir coluna nem duplicar destino fiscal", () => { const f = layoutValido(); delete f.mapeamento["Status"]; expect(layoutSchema.safeParse(f).success).toBe(false); f.mapeamento["Status"] = "nome_tomador"; expect(layoutSchema.safeParse(f).success).toBe(false); });
  it("padrão é cabeçalho na linha 1 e competência do lote", () => { const f = layoutInicial(clienteLayout.id); expect(f.linha_cabecalho).toBe(1); expect(f.competencia_origem).toBe("lote"); expect(f.regras.descricao_origem).toBe("modelo"); });
  it("nova aba preserva apenas mapeamentos presentes", () => { const f = mapearColunas(layoutValido(), ["Nome", "Nova coluna"]); expect(f.mapeamento).toEqual({ Nome: "nome_tomador", "Nova coluna": "ignorar" }); expect(f.coluna_identificador).toBe(""); });
});
describe("Prévia fiscal", () => {
  const preview = (f = layoutValido(), ex = exemploLayout, name = "notas_novembro_2026.xlsx") => previaNota(f, clienteLayout, ex, name, "São Paulo", { mes: 12, ano: 2026 });
  it("usa mês capitalizado, aluno e tributos com duas casas e vírgula", () => expect(montarDescricao("{mes}/{ano}{aluno} · {valor_tributos} · {aliquota}", 12, 2026, "ANA", 1000, 8.5)).toBe("Dezembro/2026 - Aluno: ANA · 85,00 · 8,5"));
  it("omite marcador do aluno quando ausente", () => expect(montarDescricao("{mes}{aluno}", 12, 2026, "", 1000, 8.5)).toBe("Dezembro"));
  it("monta descrição do modelo e calcula tributos nota a nota", () => { const p = preview(); expect(p.servico[2]?.value).toBe("Serviço em Dezembro/2026 - Aluno: ANA. Lei 12.741: R$ 85,00 (8,5%)"); expect(p.valores[1]?.value.replace(/\s/g, "")).toBe("R$85,00"); });
  it("acrescenta a frase da Lei 12.741 à descrição da coluna", () => { const f = layoutValido(); f.regras.descricao_origem = "coluna"; expect(preview(f).servico[2]?.value).toContain("OBS: Lei 12741/2012 valor aproximado tributos R$ 85,00 aliquota 8,5%"); });
  it("lê competência do nome do arquivo", () => { const f = layoutValido(); f.competencia_origem = "arquivo"; expect(preview(f).topo[0]?.value).toBe("11/2026"); });
  it("lê competência da coluna", () => { const f = layoutValido(); f.competencia_origem = "coluna"; expect(preview(f).topo[0]?.value).toBe("12/2026"); });
  it("identificador inclui mês e 1ª nota quando múltiplas", () => { const f = layoutValido(); f.multiplas_por_identificador = true; expect(preview(f).topo[1]?.value).toBe("12345678901 · 12/2026 · 1ª nota"); });
  it("campos sem mapeamento não recebem valores inventados", () => { const f = layoutValido(); f.mapeamento["CPF"] = "ignorar"; expect(preview(f).tomador[0]).toMatchObject({ value: "—", origem: "falta" }); });
  it("mostra PIS/COFINS, retenções e IBS/CBS com a origem no cadastro", () => { const fields = preview().valores.slice(3); expect(fields.map(f => f.label)).toEqual(["PIS/COFINS", "Retenções", "IBS/CBS"]); expect(fields.map(f => f.value)).toEqual(["08 – Sem incidência (Simples Nacional)", "0 – Não retidos", "000 / 000001 – Tributada integralmente · cIndOp 030101"]); expect(fields.every(f => f.origem === "cadastro" && f.detalhe === "Cadastro do cliente")).toBe(true); });
  it("formata valores BR e rejeita vazios", () => { expect(numeroBR("R$ 1.234,56")).toBe(1234.56); expect(numeroBR("")).toBeNull(); expect(numeroBR("—")).toBeNull(); });
  it("interpreta competências numéricas e nomes com acento", () => { expect(lerCompetencia("notas_março_2026.xlsx")).toEqual({ mes: 3, ano: 2026 }); expect(lerCompetencia("2026-12")).toEqual({ mes: 12, ano: 2026 }); expect(lerCompetencia("13/2026")).toBeNull(); });
});
describe("Leitura local SheetJS", () => {
  for (const bookType of ["xlsx", "xls", "csv"] as const) it(`lê ${bookType}, cabeçalho e primeira linha imediatamente abaixo`, async () => {
    const book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([["Título"], ["CPF", "Nome", "Valor"], ["12345678901", "Teste", 1000], ["999", "Não usar na prévia", 2000]]), "Dados");
    const parsed = await lerPlanilha(XLSX.write(book, { type: "array", bookType }));
    const name = parsed.SheetNames[0]; if (!name) throw new Error("Sem aba");
    const result = await exemploDaAba(parsed, name, 2); expect(result.colunas).toEqual(["CPF", "Nome", "Valor"]); expect(result.exemplo).toEqual({ CPF: "12345678901", Nome: "Teste", Valor: "1000" });
  });
  it("distingue nomes duplicados e colunas sem título", () => expect(extrairColunas([["Nome", "Nome", ""], ["A", "B", "C"]], 1).colunas).toEqual(["Nome", "Nome (2)", "Coluna 3"]));
  it("preserva a posição das colunas vazias do Excel", () => { const header: string[] = []; header[0] = "CPF"; header[2] = "Valor"; expect(extrairColunas([header, ["123", "Sem título", "10"]], 1)).toEqual({ colunas: ["CPF", "Coluna 2", "Valor"], exemplo: { CPF: "123", "Coluna 2": "Sem título", Valor: "10" } }); });
});