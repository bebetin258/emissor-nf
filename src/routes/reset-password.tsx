import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/emissor/head";
import { NOME_EMPRESA } from "@/config";
import { supabase } from "@/integrations/supabase/client";
import { authenticatedUser } from "@/lib/emissor/auth";
export const Route = createFileRoute("/reset-password")({
  ssr: false,
  beforeLoad: ({ location }) => ({ recoveryRequested: new URLSearchParams(location.hash.replace(/^#/, "")).get("type") === "recovery" }),
  head: () => pageHead("Redefinir senha", "Redefinição de senha de acesso ao Emissor NFS-e."), component: ResetPassword,
});
function ResetPassword() {
  const { recoveryRequested } = Route.useRouteContext();
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let active = true;
    void authenticatedUser().then(user => {
      if (!active) return;
      const recovery = recoveryRequested || sessionStorage.getItem("nfse-password-recovery") === "1";
      setReady(Boolean(user && recovery)); setChecking(false);
    }).catch(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, [recoveryRequested]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ready || busy) return;
    const fields = new FormData(e.currentTarget);
    const password = String(fields.get("password") ?? "");
    if (password !== fields.get("confirm")) { setNotice("As senhas não coincidem."); return; }
    setBusy(true); setNotice("");
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) { setNotice(error.code === "same_password" ? "Escolha uma senha diferente da anterior." : "Não foi possível atualizar a senha. Confira os requisitos ou solicite um novo link."); return; }
      sessionStorage.removeItem("nfse-password-recovery");
      setNotice("Senha atualizada com sucesso."); setReady(false);
    } catch { setNotice("Não foi possível conectar. Tente novamente."); }
    finally { setBusy(false); }
  }
  return <main className="login-page"><section className="login-card"><div className="login-brand"><h1>Emissor NFS-e</h1><p>{NOME_EMPRESA}</p></div><div className="recovery-heading"><h2>Redefinir senha</h2><p>{checking ? "Verificando link…" : ready ? "Escolha sua nova senha." : notice || "Link inválido ou expirado. Solicite um novo link na tela de acesso."}</p></div>
    {ready && <form onSubmit={submit}><div className="field"><label htmlFor="new-password">Nova senha</label><Input id="new-password" name="password" type="password" autoComplete="new-password" minLength={6} required disabled={busy}/></div><div className="field"><label htmlFor="confirm-password">Confirmar senha</label><Input id="confirm-password" name="confirm" type="password" autoComplete="new-password" minLength={6} required disabled={busy}/></div>{notice && <p role="alert" className="login-notice">{notice}</p>}<Button className="login-submit" type="submit" disabled={busy}>{busy ? "Salvando…" : "Salvar nova senha"}</Button></form>}
    {!checking && !ready && <Button asChild className="login-submit"><Link to="/login">{notice === "Senha atualizada com sucesso." ? "Continuar" : "Voltar para entrar"}</Link></Button>}
  </section></main>;
}
