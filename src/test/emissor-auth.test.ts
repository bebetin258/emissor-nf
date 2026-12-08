import { beforeEach, describe, expect, it, vi } from "vitest";
const { getUser, getSession } = vi.hoisted(() => ({ getUser: vi.fn(), getSession: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getUser, getSession } } }));
import { authenticatedUser } from "@/lib/emissor/auth";
describe("Acesso único com sessão validada", () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it("recusa acesso sem usuário confirmado pelo serviço de autenticação", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: null });
    expect(await authenticatedUser()).toBeNull();
  });
  it("recusa sessão revogada mesmo que contenha dados locais de usuário", async () => {
    getSession.mockResolvedValue({ data: { session: { user: { id: "local-user" } } } });
    getUser.mockResolvedValue({ data: { user: { id: "local-user" } }, error: { message: "Revoked" } });
    expect(await authenticatedUser()).toBeNull();
    expect(getSession).not.toHaveBeenCalled();
  });
  it("aceita somente o usuário validado pelo serviço de autenticação", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "confirmed-user" } }, error: null });
    expect((await authenticatedUser())?.id).toBe("confirmed-user");
    expect(getUser).toHaveBeenCalledOnce();
  });
});
