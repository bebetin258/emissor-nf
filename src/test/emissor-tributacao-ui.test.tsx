import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TributacaoCampos } from "@/components/emissor/tributacao-campos";
import { tributacaoPadrao, type TributacaoBaseForm } from "@/lib/emissor/tributacao";

const valor = { ...tributacaoPadrao, ibscbs_cindop: "030101" };
function campos(value: TributacaoBaseForm = valor, onChange = vi.fn()) {
  render(<TributacaoCampos prefix="teste" value={value} onChange={onChange}/>);
  return onChange;
}
describe("Campos de tributação", () => {
  it("mostra PIS/COFINS, retenção, cIndOp e a orientação da Sefin", () => {
    campos();
    expect(screen.getByLabelText("PIS/COFINS")).toBeInTheDocument();
    expect(screen.getByLabelText("Retenção de PIS/COFINS/CSLL")).toBeInTheDocument();
    expect(screen.getByLabelText("Código indicador da operação – cIndOp")).toHaveValue("030101");
    expect(screen.queryByLabelText("cClassTrib")).not.toBeInTheDocument();
    expect(screen.getByText("As alíquotas e os valores do IBS e da CBS são calculados pela Sefin na emissão.")).toBeInTheDocument();
  });
  it("mostra cClassTrib para alíquota reduzida e imunidade", () => {
    campos({ ...valor, ibscbs_cst: "200", ibscbs_cclasstrib: "000002" });
    expect(screen.getByLabelText("cClassTrib")).toHaveValue("000002");
    expect(screen.getByLabelText("Código indicador da operação – cIndOp")).toBeInTheDocument();
  });
  it("marca cIndOp como opcional na imunidade", () => {
    campos({ ...valor, ibscbs_cst: "410", ibscbs_cclasstrib: "410001", ibscbs_cindop: "" });
    expect(screen.getByLabelText("Código indicador da operação – cIndOp (opcional)")).toHaveValue("");
  });
  it("ao desligar IBS/CBS limpa as escolhas que deixam de ser usadas", () => {
    const change = campos({ ...valor, ibscbs_cst: "200", ibscbs_cclasstrib: "000002", ibscbs_cindop: "100301" });
    fireEvent.click(screen.getByLabelText("Destacar IBS e CBS na nota"));
    expect(change).toHaveBeenCalledWith({ ...valor, destacar_ibscbs: false, ibscbs_cst: "000", ibscbs_cclasstrib: "000001", ibscbs_cindop: "" });
  });
});
