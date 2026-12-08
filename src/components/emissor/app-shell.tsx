import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { LayoutDashboard, UsersRound, Sheet, Layers, FileCheck2, History, Menu, X, LogOut, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NOME_EMPRESA } from "@/config";

const items = [
  { title: "Painel", to: "/", icon: LayoutDashboard },
  { title: "Clientes", to: "/clientes", icon: UsersRound },
  { title: "Layouts de planilha", to: "/layouts", icon: Sheet },
  { title: "Lotes", to: "/lotes", icon: Layers },
  { title: "Notas emitidas", to: "/notas", icon: FileCheck2 },
  { title: "Registro de alterações", to: "/alteracoes", icon: History },
] as const;

export function AppShell() {
  const [open, setOpen] = useState(false);
  const path = useRouterState({ select: s => s.location.pathname });
  return <div className="app-frame">
    <header className="mobile-header">
      <Link to="/" className="brand-name">Emissor NFS-e</Link>
      <Button variant="sidebar" size="icon" aria-label={open ? "Fechar menu" : "Abrir menu"} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</Button>
    </header>
    <aside className={`app-sidebar ${open ? "is-open" : ""}`}>
      <div className="sidebar-brand"><Link to="/" className="brand-name">Emissor NFS-e</Link><p>Emissão em lote · API nacional</p></div>
      <nav aria-label="Menu principal" className="sidebar-nav">
        {items.map(item => <Button variant="sidebar" asChild key={item.to} className={path === item.to || (item.to !== "/" && path.startsWith(item.to)) ? "nav-active" : ""}>
          <Link to={item.to} onClick={() => setOpen(false)}><item.icon/><span>{item.title}</span></Link>
        </Button>)}
      </nav>
      <footer className="sidebar-footer"><strong>{NOME_EMPRESA}</strong><p>—</p><Button asChild variant="sidebar" className="sign-out"><Link to="/login"><LogOut/>Sair</Link></Button></footer>
    </aside>
    <main className="app-main"><Outlet/></main>
  </div>;
}

export function ConstructionPage({ title }: { title: string }) {
  return <><div className="page-heading"><div><h1>{title}</h1></div></div><div className="construction-state"><div className="construction-icon"><Sheet/></div><h2>Em construção</h2><Button variant="link" asChild><Link to="/">Voltar ao painel <ChevronRight/></Link></Button></div></>;
}
