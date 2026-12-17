import type { ComponentProps, ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { action, navigate } = vi.hoisted(() => ({ action: vi.fn(), navigate: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <>{children}</>,
  useNavigate: () => navigate,
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => action }));
vi.mock("@/lib/emissor/lotes.functions", () => ({ criarLote: {}, validarLote: {} }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { storage: { from: vi.fn() } } }));
import { LoteNovo } from "@/components/emissor/lote-novo";
import { tributacaoPadrao } from "@/lib/emissor/tributacao";

const clienteId = "bc9bdf80-03a3-4be5-9d14-69e1d8e55566";
const outroId = "d2a26fa4-6f07-4f65-bda3-46a02a640ec2";
const revisao = "2026-12-17T12:00:00+00:00";
const cliente = {
  id: clienteId, razao_social: "Empresa A", cnpj: "11222333000181", status_emissao: "homologacao",
  iss_retido: false, ...tributacaoPadrao, ibscbs_cindop: "030101",
};
const layout = {
  id: "layout", cliente_id: clienteId, nome: "Layout", aba: null, linha_cabecalho: 1,
  mapeamento: { Documento: "cpf_cnpj_tomador", Nome: "nome_tomador", Valor: "valor", Identificador: "ignorar" },
  regras: { colunas: ["Documento", "Nome", "Valor", "Identificador"], descricao_origem: "modelo", pendencia_se: { ativo: false, coluna: "", contem: "" } },
  competencia_origem: "lote", coluna_identificador: "Identificador", multiplas_por_identificador: false,
  criado_em: revisao, atualizado_em: revisao,
};
const certificado = { id: "cert", cliente_id: clienteId, ativo: true, cnpj_titular: cliente.cnpj, valido_ate: "2099-12-31", situacao: "valido", criado_em: revisao };
function tela(dados?: Partial<ComponentProps<typeof LoteNovo>["dados"]>) {
  const value = { clientes: [cliente], layouts: [layout], certificados: [certificado], ...dados } as ComponentProps<typeof LoteNovo>["dados"];
  return render(<QueryClientProvider client={new QueryClient()}><LoteNovo dados={value}/></QueryClientProvider>);
}
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("Tributação na tela do novo lote", () => {
  it("abre preenchida pelo cadastro e sinaliza quando ISS é alterado", () => {
    tela();
    expect(screen.getByRole("button", { name: "Tributação deste lote" })).toBeInTheDocument();
    expect(screen.getByLabelText("PIS/COFINS")).toHaveTextContent("08 – Sem incidência (Simples Nacional)");
    expect(screen.getByLabelText("Onde o serviço é prestado")).toHaveTextContent("030101 - Atendimento presencial no endereço da empresa");
    expect(screen.getByLabelText("ISS retido")).toHaveTextContent("Não");
    expect(screen.getByText(/IBS\/CBS integral \(030101 - presencial na empresa\)/)).toBeInTheDocument();
    expect(screen.queryByText("Alterada neste lote")).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("ISS retido"));
    fireEvent.click(screen.getByRole("option", { name: "Sim" }));
    expect(screen.getByText("Alterada neste lote")).toBeInTheDocument();
  });
  it("troca todos os padrões ao selecionar outro cliente", () => {
    const outro = { ...cliente, id: outroId, razao_social: "Empresa B", piscofins_cst: "06", iss_retido: true };
    const outroLayout = { ...layout, cliente_id: outroId };
    tela({ clientes: [cliente, outro], layouts: [layout, outroLayout] });
    fireEvent.click(screen.getByLabelText("Cliente"));
    fireEvent.click(screen.getByRole("option", { name: "Empresa B" }));
    expect(screen.getByLabelText("PIS/COFINS")).toHaveTextContent("06 – Alíquota zero");
    expect(screen.getByLabelText("ISS retido")).toHaveTextContent("Sim");
    expect(screen.queryByText("Alterada neste lote")).not.toBeInTheDocument();
  });
  it("bloqueia a validação quando o cIndOp obrigatório está vazio", () => {
    tela({ clientes: [{ ...cliente, ibscbs_cindop: "" }] });
    fireEvent.change(screen.getByLabelText("Competência (MM/AAAA)"), { target: { value: "122026" } });
    const arquivo = document.querySelector('input[type="file"]');
    expect(arquivo).not.toBeNull();
    fireEvent.change(arquivo!, { target: { files: [new File(["conteúdo"], "notas.xlsx")] } });
    fireEvent.click(screen.getByRole("button", { name: "Validar planilha" }));
    expect(screen.getByText("Revise a tributação deste lote.")).toBeInTheDocument();
    expect(screen.getByText("Informe o cIndOp com 6 dígitos para esta situação.")).toBeInTheDocument();
    expect(action).not.toHaveBeenCalled();
  });
});
