import { useRef, useState } from "react";
import { ShieldCheck, Upload, Info } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EMISSOR_API_URL } from "@/config";
import { supabase } from "@/integrations/supabase/client";
import { certificadoResposta, dataBR, situacaoCertificado, type Certificado } from "@/lib/emissor/clientes";
import { documento } from "@/lib/emissor/format";

export function CertificadoBadge({ certificado }: { certificado: Certificado | null }) {
  const state = situacaoCertificado(certificado);
  const label = state === "ausente" ? "Não cadastrado" : state === "vencido" ? "Vencido" : state === "vencendo" ? `Vence em ${certificado?.dias_para_vencer ?? 0} dias` : `Válido · vence ${dataBR(certificado?.valido_ate ?? null)}`;
  return <span className={`status-pill ${state === "valido" ? "status-success" : state === "vencido" ? "status-danger" : "status-warning"}`}>{label}</span>;
}
export function ClienteCertificado({ id, certificado, refresh }: { id?: string; certificado: Certificado | null; refresh: () => Promise<void> }) {
  const form = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const disabled = !EMISSOR_API_URL || !id || busy;
  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || !id || !form.current) return;
    const element = form.current;
    const payload = new FormData(element);
    // The password is read only for the request, never stored in React or browser storage.
    const passwordInput = element.querySelector<HTMLInputElement>('input[name="senha"]');
    if (passwordInput) passwordInput.value = "";
    const file = payload.get("arquivo");
    const password = payload.get("senha");
    setResult(null);
    if (!(file instanceof File) || !/\.(pfx|p12)$/i.test(file.name) || file.size === 0 || file.size > 10 * 1024 * 1024) {
      setResult({ ok: false, message: "Selecione um arquivo .pfx ou .p12 de até 10 MB." }); return;
    }
    if (!z.string().min(1).max(4096).safeParse(password).success || !z.uuid().safeParse(id).success) {
      setResult({ ok: false, message: "Informe a senha do certificado e salve o cadastro antes de enviar." }); return;
    }
    setBusy(true);
    try {
      const endpoint = new URL(EMISSOR_API_URL);
      if (endpoint.protocol !== "https:") throw new Error("O serviço de emissão precisa de um endereço HTTPS.");
      const { data } = await supabase.auth.getSession();
      if (!data.session?.access_token) throw new Error("Sua sessão expirou. Entre novamente.");
      payload.set("cliente_id", id);
      const response = await fetch(`${EMISSOR_API_URL.replace(/\/$/, "")}/certificados`, { method: "POST", headers: { Authorization: `Bearer ${data.session.access_token}` }, body: payload, signal: AbortSignal.timeout(60_000) });
      const json: unknown = await response.json();
      if (!response.ok) {
        const error = z.object({ message: z.string().max(500).optional(), detail: z.string().max(500).optional(), mensagem: z.string().max(500).optional() }).safeParse(json);
        throw new Error(error.success ? error.data.message ?? error.data.detail ?? error.data.mensagem ?? "Não foi possível validar o certificado. Confira o arquivo e a senha." : "Não foi possível validar o certificado. Confira o arquivo e a senha.");
      }
      const parsed = certificadoResposta.safeParse(json);
      if (!parsed.success) throw new Error("O serviço retornou uma resposta inválida. Tente novamente.");
      setResult({ ok: parsed.data.cnpj_confere, message: parsed.data.cnpj_confere ? `Senha abre o arquivo ✓ · CNPJ confere ✓ · Vence em ${dataBR(parsed.data.valido_ate)}` : `Senha abre o arquivo ✓ · O CNPJ do titular (${documento(parsed.data.cnpj_titular)}) não confere com o cliente.` });
      element.reset();
      try { await refresh(); } catch { setResult({ ok: false, message: "O certificado foi recebido, mas não foi possível atualizar os dados. Recarregue a página." }); }
    } catch (error) {
      setResult({ ok: false, message: error instanceof Error && error.name !== "TypeError" && error.name !== "TimeoutError" ? error.message : "Não foi possível acessar o serviço de emissão. Tente novamente." });
    } finally { payload.delete("senha"); setBusy(false); }
  }
  return <section className="client-section" aria-labelledby="certificado-heading">
    <div className="client-section-title"><ShieldCheck/><h2 id="certificado-heading">Certificado digital A1</h2></div>
    {certificado ? <div className="certificate-current"><CertificadoBadge certificado={certificado}/><dl><div><dt>CNPJ do titular</dt><dd>{documento(certificado.cnpj_titular ?? "")}</dd></div><div><dt>Titular</dt><dd>{certificado.titular_nome ?? "—"}</dd></div><div><dt>Validade</dt><dd>{dataBR(certificado.valido_de)} a {dataBR(certificado.valido_ate)}</dd></div><div><dt>Dias para vencer</dt><dd>{certificado.dias_para_vencer ?? "—"}</dd></div></dl></div> : <p className="section-note">Nenhum certificado cadastrado</p>}
    {!EMISSOR_API_URL && <div className="notice notice-warning"><Info/><span>O serviço de emissão ainda não foi configurado.</span></div>}
    {!id && <p className="section-note">Salve o cliente antes de enviar o certificado.</p>}
    <form ref={form} onSubmit={upload} className="certificate-form" autoComplete="off">
      <div className="field"><label htmlFor="cert-arquivo">Arquivo .pfx / .p12</label><Input id="cert-arquivo" name="arquivo" type="file" accept=".pfx,.p12" disabled={disabled} required/></div>
      <div className="field"><label htmlFor="cert-senha">Senha do certificado</label><Input id="cert-senha" name="senha" type="password" autoComplete="new-password" maxLength={4096} disabled={disabled} required/></div>
      <Button type="submit" disabled={disabled}><Upload/>{busy ? "Validando…" : "Enviar e validar certificado"}</Button>
    </form>
    {result && <div role={result.ok ? "status" : "alert"} className={`notice ${result.ok ? "notice-success" : "notice-danger"}`}>{result.message}</div>}
    <p className="section-note">O arquivo e a senha ficam criptografados. Depois de salva, a senha não é exibida, só pode ser trocada.</p>
  </section>;
}