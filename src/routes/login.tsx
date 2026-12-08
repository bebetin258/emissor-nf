import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Eye, EyeOff, LockKeyhole, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NOME_EMPRESA } from "@/config";
import { pageHead } from "@/lib/emissor/head";
export const Route = createFileRoute("/login")({ head: () => pageHead("Entrar", "Acesso da empresa ao Emissor NFS-e Nacional."), component: Login });
function Login() {
  const [show, setShow] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [notice, setNotice] = useState(false);
  return <main className="login-page"><section className="login-card">
    <div className="login-brand"><h1>Emissor NFS-e</h1><p>{NOME_EMPRESA}</p></div>
    {recovery && <div className="recovery-heading"><h2>Recuperar senha</h2><p>Informe o e-mail da sua conta.</p></div>}
    <form onSubmit={e => { e.preventDefault(); setNotice(true); }}>
      <div className="field"><label htmlFor="email">E-mail</label><Input id="email" name="email" type="email" autoComplete="email" placeholder="seu@email.com.br" required/></div>
      {!recovery && <div className="field"><label htmlFor="password">Senha</label><div className="password-field"><Input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" placeholder="Digite sua senha" required/><Button variant="ghost" size="icon" type="button" aria-label={show ? "Ocultar senha" : "Mostrar senha"} onClick={() => setShow(!show)}>{show ? <EyeOff/> : <Eye/>}</Button></div></div>}
      {notice && <div role="alert" className="login-notice"><AlertCircle/><p>O acesso ainda não está disponível. É necessário conectar o banco existente da empresa.</p></div>}
      <Button className="login-submit" type="submit">{recovery ? "Enviar link de recuperação" : "Entrar"}</Button>
    </form>
    <Button variant="link" className="forgot-password" onClick={() => { setRecovery(!recovery); setNotice(false); }}>{recovery ? "Voltar para entrar" : "Esqueci minha senha"}</Button>
    <div className="login-footer"><LockKeyhole/><span>Acesso exclusivo da empresa</span></div>
  </section></main>;
}
