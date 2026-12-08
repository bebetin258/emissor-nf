import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/emissor/head";
import { NOME_EMPRESA } from "@/config";
export const Route = createFileRoute("/reset-password")({ head: () => pageHead("Redefinir senha", "Redefinição de senha de acesso ao Emissor NFS-e."), component: ResetPassword });
function ResetPassword() {
  return <main className="login-page"><section className="login-card"><div className="login-brand"><h1>Emissor NFS-e</h1><p>{NOME_EMPRESA}</p></div><div className="recovery-heading"><h2>Redefinir senha</h2><p>A recuperação de senha estará disponível após conectar a conta da empresa.</p></div><Button asChild className="login-submit"><Link to="/login">Voltar para entrar</Link></Button></section></main>;
}
