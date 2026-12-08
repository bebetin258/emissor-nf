import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Eye, EyeOff, LockKeyhole, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NOME_EMPRESA } from "@/config";
import { pageHead } from "@/lib/emissor/head";
import { supabase } from "@/integrations/supabase/client";
import { authenticatedUser, authErrorMessage } from "@/lib/emissor/auth";
export const Route = createFileRoute("/login")({
  ssr: false,
  beforeLoad: async () => { if (await authenticatedUser()) throw redirect({ to: "/", replace: true }); },
  head: () => pageHead("Entrar", "Acesso da empresa ao Emissor NFS-e Nacional."), component: Login,
});
function Login() {
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    setBusy(true); setNotice("");
    try {
      if (recovery) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        setNotice(error ? authErrorMessage(error, true) : "Se este e-mail estiver cadastrado, você receberá um link para redefinir a senha.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) { setNotice(authErrorMessage(error)); return; }
        if (!await authenticatedUser()) { setNotice("Não foi possível confirmar o acesso. Tente novamente."); return; }
        await navigate({ to: "/", replace: true });
      }
    } catch { setNotice("Não foi possível conectar. Verifique sua conexão e tente novamente."); }
    finally { setBusy(false); }
  }
  return <main className="login-page"><section className="login-card">
    <div className="login-brand"><h1>Emissor NFS-e</h1><p>{NOME_EMPRESA}</p></div>
    {recovery && <div className="recovery-heading"><h2>Recuperar senha</h2><p>Informe o e-mail da sua conta.</p></div>}
    <form onSubmit={submit}>
      <div className="field"><label htmlFor="email">E-mail</label><Input id="email" name="email" type="email" autoComplete="email" placeholder="seu@email.com.br" required disabled={busy}/></div>
      {!recovery && <div className="field"><label htmlFor="password">Senha</label><div className="password-field"><Input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" placeholder="Digite sua senha" required disabled={busy}/><Button variant="ghost" size="icon" type="button" aria-label={show ? "Ocultar senha" : "Mostrar senha"} onClick={() => setShow(!show)}>{show ? <EyeOff/> : <Eye/>}</Button></div></div>}
      {notice && <div role="alert" className="login-notice"><AlertCircle/><p>{notice}</p></div>}
      <Button className="login-submit" type="submit" disabled={busy}>{busy ? (recovery ? "Enviando…" : "Entrando…") : recovery ? "Enviar link de recuperação" : "Entrar"}</Button>
    </form>
    <Button variant="link" className="forgot-password" disabled={busy} onClick={() => { setRecovery(!recovery); setNotice(""); }}>{recovery ? "Voltar para entrar" : "Esqueci minha senha"}</Button>
    <div className="login-footer"><LockKeyhole/><span>Acesso exclusivo da empresa</span></div>
  </section></main>;
}
