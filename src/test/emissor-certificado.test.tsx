import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ClienteCertificado } from "@/components/emissor/cliente-certificado";

vi.mock("@/config", () => ({ EMISSOR_API_URL: "" }));
describe("Certificado sem serviço configurado", () => {
  it("desabilita arquivo, senha e envio quando EMISSOR_API_URL está vazio", () => {
    const refresh = vi.fn(async () => {});
    render(<ClienteCertificado id="bc9bdf80-03a3-4be5-9d14-69e1d8e55566" certificado={null} refresh={refresh}/>);
    expect(screen.getByLabelText("Arquivo .pfx / .p12")).toBeDisabled();
    expect(screen.getByLabelText("Senha do certificado")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Enviar e validar certificado" })).toBeDisabled();
    const form = screen.getByRole("button", { name: "Enviar e validar certificado" }).closest("form");
    if (!form) throw new Error("Formulário de certificado não encontrado");
    fireEvent.submit(form);
    expect(refresh).not.toHaveBeenCalled();
  });
});