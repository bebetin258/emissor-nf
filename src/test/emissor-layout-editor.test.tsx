import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as XLSX from "xlsx";
import { LayoutEditor } from "@/components/emissor/layout-editor";
import type { Layout } from "@/lib/emissor/layouts";
import { clienteLayout, layoutValido } from "./emissor-layouts-fixture";
const { save } = vi.hoisted(() => ({ save: vi.fn(async () => ({ id: "saved" })) }));
vi.mock("@/lib/emissor/layouts.functions", () => ({ saveLayout: save }));
beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => { cleanup(); vi.clearAllMocks(); vi.unstubAllGlobals(); });
const saved: Layout = { ...layoutValido(), id: "saved", nome: "Layout padrão", criado_em: "2026-12-08T12:00:00Z", atualizado_em: "2026-12-08T12:00:00Z" };
function mount(layout: Layout | undefined) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}><LayoutEditor cliente={clienteLayout} saved={layout} municipio="São Paulo"/></QueryClientProvider>);
}
describe("Interações do layout", () => {
  it("não permite salvar um layout sem campos obrigatórios", () => { mount(undefined); expect(screen.getByRole("button", { name: "Salvar layout" })).toBeDisabled(); });
  it("permite mapear colunas manualmente e bloqueia salvar quando um campo obrigatório vira Não usar", async () => {
    mount(saved);
    fireEvent.keyDown(screen.getByRole("combobox", { name: "Mapear CPF" }), { key: "ArrowDown" });
    fireEvent.click(await screen.findByRole("option", { name: /^Não usar$/ }));
    expect(screen.getByRole("button", { name: "Salvar layout" })).toBeDisabled();
    fireEvent.keyDown(screen.getByRole("combobox", { name: "Mapear CPF" }), { key: "ArrowDown" });
    fireEvent.click(await screen.findByRole("option", { name: /^CPF\/CNPJ do tomador$/ }));
    expect(screen.getByRole("button", { name: "Salvar layout" })).toBeEnabled();
  });
  it("lê arquivo local, atualiza prévia e salva sem enviar valores de exemplo", async () => {
    const { container } = mount(saved);
    const book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([["CPF", "Nome", "Valor", "Aluno", "Mês", "Descrição", "Status"], ["12345678901", "TESTE LOCAL", 1000, "ANA", "12/2026", "Mensalidade", "Ativo"]]), "Dados");
    const bytes = XLSX.write(book, { bookType: "xlsx", type: "array" });
    const file = new File([], "notas_novembro_2026.xlsx"); Object.defineProperty(file, "arrayBuffer", { value: async () => bytes });
    const input = container.querySelector('input[type="file"]'); if (!input) throw new Error("Entrada não encontrada");
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() => expect(screen.getByRole("button", { name: "Trocar planilha" })).toBeEnabled());
    fireEvent.click(screen.getByRole("radio", { name: "Está no nome do arquivo (ex.: notas_novembro_2026.xlsx)" }));
    await waitFor(() => expect(container.querySelector("article")?.textContent).toContain("Novembro/2026 - Aluno: ANA"));
    fireEvent.click(screen.getByRole("button", { name: "Salvar layout" }));
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    const call = save.mock.calls[0]; expect(call).toBeDefined();
    // The actual submitted request only contains layout configuration.
    const payload = JSON.stringify(call); expect(payload).not.toContain("TESTE LOCAL"); expect(payload).not.toContain("12345678901"); expect(payload).toContain('"competencia_origem":"arquivo"');
    await waitFor(() => expect(screen.getByRole("button", { name: "Cancelar" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.getByRole("button", { name: "Enviar planilha" })).toBeEnabled(); expect(container.querySelector("article")?.textContent).not.toContain("TESTE LOCAL");
  });
});