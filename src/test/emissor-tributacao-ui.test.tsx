import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TributacaoCampos } from "@/components/emissor/tributacao-campos";
import { tributacaoPadrao, type TributacaoBaseForm } from "@/lib/emissor/tributacao";

const valor = { ...tributacaoPadrao, ibscbs_cindop: "030101" };
function campos(value: TributacaoBaseForm = valor, onChange = vi.fn()) {
  render(<TributacaoCampos prefix="teste" value={value} onChange={onChange}/>);
  return onChange;
}
beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("Campos de tributação", () => {
  it("mostra PIS/COFINS, retenção, a lista de locais e as orientações", () => {
    campos();
    expect(screen.getByLabelText("PIS/COFINS")).toBeInTheDocument();
    expect(screen.getByLabelText("Retenção de PIS/COFINS/CSLL")).toBeInTheDocument();
    expect(screen.getByLabelText("Onde o serviço é prestado")).toHaveTextContent("030101 - Atendimento presencial no endereço da empresa (ex.: escola, academia, clínica, salão)");
    expect(screen.queryByLabelText("Digite o código de 6 dígitos")).not.toBeInTheDocument();
    expect(screen.getByText("Na dúvida, confirme com o contador.")).toBeInTheDocument();
    expect(screen.queryByLabelText("cClassTrib")).not.toBeInTheDocument();
    expect(screen.getByText("As alíquotas e os valores do IBS e da CBS são calculados pela Sefin na emissão.")).toBeInTheDocument();
  });
  it("mostra cClassTrib para alíquota reduzida e imunidade", () => {
    campos({ ...valor, ibscbs_cst: "200", ibscbs_cclasstrib: "000002" });
    expect(screen.getByLabelText("cClassTrib")).toHaveValue("000002");
    expect(screen.getByLabelText("Onde o serviço é prestado")).toBeInTheDocument();
  });
  it("mantém o local sem obrigatoriedade na imunidade", () => {
    campos({ ...valor, ibscbs_cst: "410", ibscbs_cclasstrib: "410001", ibscbs_cindop: "" });
    expect(screen.getByLabelText("Onde o serviço é prestado")).toHaveTextContent("Selecione");
    expect(screen.queryByLabelText("Digite o código de 6 dígitos")).not.toBeInTheDocument();
  });
  it("grava somente o código ao escolher uma opção da lista", () => {
    const change = campos();
    fireEvent.click(screen.getByLabelText("Onde o serviço é prestado"));
    fireEvent.click(screen.getByRole("option", { name: "100301 - Consultoria, assessoria e serviços em geral para clientes no Brasil" }));
    expect(change).toHaveBeenCalledWith({ ...valor, ibscbs_cindop: "100301" });
  });
  it("mostra o campo de Outro código e aceita somente seis dígitos", () => {
    const change = campos();
    fireEvent.click(screen.getByLabelText("Onde o serviço é prestado"));
    fireEvent.click(screen.getByRole("option", { name: "Outro código - digitar um código que não está na lista" }));
    const input = screen.getByLabelText("Digite o código de 6 dígitos");
    fireEvent.change(input, { target: { value: "12a34567" } });
    expect(change).toHaveBeenLastCalledWith({ ...valor, ibscbs_cindop: "123456" });
  });
  it("abre um código gravado fora da lista em Outro código com o valor preenchido", () => {
    campos({ ...valor, ibscbs_cindop: "999999" });
    expect(screen.getByLabelText("Onde o serviço é prestado")).toHaveTextContent("Outro código - digitar um código que não está na lista");
    expect(screen.getByLabelText("Digite o código de 6 dígitos")).toHaveValue("999999");
  });
  it("ao desligar IBS/CBS limpa as escolhas que deixam de ser usadas", () => {
    const change = campos({ ...valor, ibscbs_cst: "200", ibscbs_cclasstrib: "000002", ibscbs_cindop: "100301" });
    fireEvent.click(screen.getByLabelText("Destacar IBS e CBS na nota"));
    expect(change).toHaveBeenCalledWith({ ...valor, destacar_ibscbs: false, ibscbs_cst: "000", ibscbs_cclasstrib: "000001", ibscbs_cindop: "" });
  });
});
