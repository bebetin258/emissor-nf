import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
const { remove } = vi.hoisted(() => ({ remove: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/emissor/lotes.functions", () => ({ excluirLote: remove }));
import { LoteExcluir } from "@/components/emissor/lote-excluir";
const lote = { id: "bc9bdf80-03a3-4be5-9d14-69e1d8e55566", status: "erro", competencia: "2026-12", total_linhas: 3 };
function mount(status = "erro") {
  const success = vi.fn(); const cache = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(<QueryClientProvider client={cache}><LoteExcluir lote={{ ...lote, status }} cliente="Empresa" onSuccess={success}/></QueryClientProvider>);
  return success;
}
beforeEach(() => vi.clearAllMocks());
describe("confirmação de exclusão", () => {
  it("exige confirmação, permite cancelar sem excluir e informa sucesso", async () => {
    remove.mockResolvedValue({ id: lote.id }); const success = mount();
    fireEvent.click(screen.getByRole("button", { name: "Excluir lote" }));
    expect(screen.getByRole("alertdialog")).toHaveTextContent("Empresa · competência 12/2026 · 3 linhas");
    expect(remove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(remove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Excluir lote" }));
    fireEvent.click(screen.getByRole("alertdialog").querySelector("button:last-child")!);
    await waitFor(() => expect(success).toHaveBeenCalledTimes(1));
    expect(remove).toHaveBeenCalledWith({ data: { id: lote.id } });
  });
  it("mostra erro dentro do diálogo e não sinaliza sucesso", async () => {
    remove.mockRejectedValue(new Error("Este lote tem notas já enviadas à Sefin")); const success = mount();
    fireEvent.click(screen.getByRole("button", { name: "Excluir lote" }));
    fireEvent.click(screen.getByRole("alertdialog").querySelector("button:last-child")!);
    expect(await screen.findByRole("alert")).toHaveTextContent("notas já enviadas"); expect(success).not.toHaveBeenCalled();
  });
  it.each(["concluido", "emitindo"])("não mostra botão em %s", status => {
    mount(status); expect(screen.queryByRole("button", { name: "Excluir lote" })).not.toBeInTheDocument();
  });
  it("desabilita confirmação e cancelamento enquanto exclui", async () => {
    let finish!: (value: { id: string }) => void;
    remove.mockReturnValue(new Promise(resolve => { finish = resolve; })); mount();
    fireEvent.click(screen.getByRole("button", { name: "Excluir lote" }));
    fireEvent.click(screen.getByRole("alertdialog").querySelector("button:last-child")!);
    expect(await screen.findByRole("button", { name: "Excluindo…" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
    finish({ id: lote.id }); await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  });
});
