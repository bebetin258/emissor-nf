import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Building2, ReceiptText, FileDigit, Save, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { clienteSchema, defaults, exemploDescricao, formFromCliente, regimes, tributacaoAlterada, type ClienteForm as FormValues } from "@/lib/emissor/clientes";
import { saveCliente, type getCliente } from "@/lib/emissor/clientes.functions";
import { ClienteCertificado } from "./cliente-certificado";
import { ClienteProducao } from "./cliente-producao";
import { TributacaoCampos } from "./tributacao-campos";

const ufs = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];
function maskCnpj(v: string) { return v.replace(/\D/g, "").slice(0, 14).replace(/^(\d{2})(\d)/, "$1.$2").replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d)/, ".$1/$2").replace(/(\d{4})(\d)/, "$1-$2"); }
function maskCodigo(v: string) { return v.replace(/\D/g, "").slice(0, 6).replace(/^(\d{2})(\d)/, "$1.$2").replace(/^(\d{2})\.(\d{2})(\d)/, "$1.$2.$3"); }
function initial(dados?: Awaited<ReturnType<typeof getCliente>>) {
  if (!dados) return defaults;
  const form = formFromCliente(dados.cliente);
  return { ...form, cnpj: maskCnpj(form.cnpj), codigo_tributacao_nacional: maskCodigo(form.codigo_tributacao_nacional) };
}
export function ClienteForm({ dados }: { dados?: Awaited<ReturnType<typeof getCliente>> }) {
  const cliente = dados?.cliente;
  const { register, control, watch, reset, getValues, setValue, setError, clearErrors, setFocus, formState: { errors, isDirty } } = useForm<FormValues>({ defaultValues: initial(dados) });
  const [busy, setBusy] = useState(false);
  const [error, setErrorMessage] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, setPending] = useState<FormValues | null>(null);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const save = useServerFn(saveCliente);
  useEffect(() => { if (cliente) reset(initial({ cliente, certificado: null, teste: null })); }, [cliente, reset]);
  const values = watch();
  const model = values.descricao_modelo;
  const total = [values.aliquota_federal, values.aliquota_estadual, values.aliquota_municipal].reduce((sum, value) => sum + (Number(String(value).replace(",", ".")) || 0), 0);
  async function refresh() {
    await Promise.all([qc.invalidateQueries({ queryKey: ["cliente", cliente?.id] }), qc.invalidateQueries({ queryKey: ["clientes"] }), qc.invalidateQueries({ queryKey: ["dashboard"] })]);
  }
  function validate(values: FormValues) {
    clearErrors();
    const parsed = clienteSchema.safeParse(values);
    if (parsed.success) return parsed.data;
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === "string" && key in defaults) setError(key as keyof FormValues, { message: issue.message });
    }
    const first = parsed.error.issues[0]?.path[0];
    if (typeof first === "string" && first in defaults) setFocus(first as keyof FormValues);
    return null;
  }
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setErrorMessage(""); setSuccess("");
    const values = getValues();
    const parsed = validate(values);
    if (!parsed) return;
    if (cliente?.status_emissao === "producao" && tributacaoAlterada(cliente, parsed)) { setPending(values); return; }
    void persist(values, false);
  }
  async function persist(values: FormValues, confirm: boolean) {
    if (busy) return;
    setBusy(true); setPending(null); setErrorMessage("");
    try {
      const result = await save({ data: { ...(cliente ? { id: cliente.id, atualizado_em: cliente.atualizado_em } : {}), form: values, confirmarHomologacao: confirm } });
      await Promise.all([qc.invalidateQueries({ queryKey: ["clientes"] }), qc.invalidateQueries({ queryKey: ["dashboard"] }), qc.invalidateQueries({ queryKey: ["cliente", result.id] })]);
      reset(values);
      await navigate({ to: "/clientes/$id", params: { id: result.id } });
      setSuccess(confirm ? "Cliente salvo e devolvido à homologação." : "Cliente salvo com sucesso.");
    } catch (e) { setErrorMessage(e instanceof Error ? e.message : "Não foi possível salvar o cliente."); }
    finally { setBusy(false); }
  }
  function text(name: keyof FormValues, label: string, options: { max?: number; type?: string; placeholder?: string; required?: boolean; mask?: (v: string) => string } = {}) {
    const error = errors[name];
    return <div className="field" key={name}><label htmlFor={name}>{label}{options.required && <span aria-hidden="true"> *</span>}</label><Input id={name} {...register(name)} type={options.type ?? "text"} maxLength={options.max ?? 200} placeholder={options.placeholder} aria-required={options.required} aria-invalid={Boolean(error)} aria-describedby={error ? `${name}-error` : undefined} {...(options.mask ? { onChange: (e: React.ChangeEvent<HTMLInputElement>) => { const value = options.mask?.(e.target.value) ?? e.target.value; e.target.value = value; setValue(name, value, { shouldDirty: true }); } } : {})}/>{error && <p className="field-error" id={`${name}-error`}>{error.message}</p>}</div>;
  }
  function select(name: "uf" | "regime" | "iss_retido", label: string, options: [string, string][]) {
    return <div className="field"><label htmlFor={name}>{label}</label><Controller name={name} control={control} render={({ field }) => <Select value={typeof field.value === "boolean" ? String(field.value) : field.value} onValueChange={v => field.onChange(name === "iss_retido" ? v === "true" : v)} disabled={busy}><SelectTrigger ref={field.ref} onBlur={field.onBlur} id={name} aria-invalid={Boolean(errors[name])}><SelectValue placeholder="Selecione"/></SelectTrigger><SelectContent>{options.map(([value, title]) => <SelectItem key={value} value={value}>{title}</SelectItem>)}</SelectContent></Select>}/>{errors[name] && <p className="field-error">{errors[name]?.message}</p>}</div>;
  }
  return <div className="client-editor"><Button variant="link" asChild className="back-link"><Link to="/clientes"><ArrowLeft/>Clientes</Link></Button><div className="page-heading"><div><h1>{cliente ? "Cadastro do cliente" : "Novo cliente"}</h1><p>{cliente?.razao_social ?? "Dados do prestador, tributação e configurações de emissão."}</p></div></div>
    {success && <div role="status" className="notice notice-success">{success}</div>}
    {error && <div role="alert" className="notice notice-danger">{error}</div>}
    <form id="cliente-form" onSubmit={submit} noValidate><fieldset disabled={busy}>
      <section className="client-section" aria-labelledby="prestador-heading"><div className="client-section-title"><Building2/><h2 id="prestador-heading">Prestador</h2></div><div className="client-grid">
        {text("cnpj", "CNPJ", { required: true, max: 18, placeholder: "00.000.000/0000-00", mask: maskCnpj })}{text("razao_social", "Razão social", { required: true })}{text("inscricao_municipal", "Inscrição municipal", { max: 30 })}
        {text("cep", "CEP", { max: 9, placeholder: "00000-000", mask: v => v.replace(/\D/g, "").slice(0, 8).replace(/^(\d{5})(\d)/, "$1-$2") })}{text("logradouro", "Logradouro")}{text("numero", "Número", { max: 20 })}{text("bairro", "Bairro", { max: 100 })}{text("cod_municipio_ibge", "Código IBGE do município", { required: true, max: 7, placeholder: "7 dígitos" })}{select("uf", "UF *", ufs.map(v => [v, v]))}{text("email", "E-mail", { type: "email", max: 255 })}{text("telefone", "Telefone", { type: "tel", max: 20, placeholder: "(00) 00000-0000" })}
      </div></section>
      <section className="client-section" aria-labelledby="tributacao-heading"><div className="client-section-title"><ReceiptText/><h2 id="tributacao-heading">Tributação e descrição</h2></div><div className="client-grid">
        {select("regime", "Regime *", Object.entries(regimes))}{text("codigo_tributacao_nacional", "Código de tributação nacional", { required: true, max: 8, placeholder: "00.00.00", mask: maskCodigo })}{text("codigo_tributacao_municipal", "Código municipal", { max: 30 })}{text("codigo_nbs", "NBS", { max: 15, placeholder: "9 dígitos" })}{select("iss_retido", "ISS retido", [["false", "Não"], ["true", "Sim"]])}
      </div><div className="tax-default-block"><h3 className="client-subheading">Padrão de tributação das notas</h3><p className="section-note">Vem preenchido em cada lote; pode ser alterado na hora de lançar.</p><TributacaoCampos prefix="cliente" disabled={busy} value={{ piscofins_cst: values.piscofins_cst, tp_ret_pis_cofins: values.tp_ret_pis_cofins, destacar_ibscbs: values.destacar_ibscbs, ibscbs_cst: values.ibscbs_cst, ibscbs_cclasstrib: values.ibscbs_cclasstrib, ibscbs_cindop: values.ibscbs_cindop ?? "" }} erros={{ piscofins_cst: errors.piscofins_cst?.message ?? "", tp_ret_pis_cofins: errors.tp_ret_pis_cofins?.message ?? "", destacar_ibscbs: "", ibscbs_cst: errors.ibscbs_cst?.message ?? "", ibscbs_cclasstrib: errors.ibscbs_cclasstrib?.message ?? "", ibscbs_cindop: errors.ibscbs_cindop?.message ?? "" }} onChange={next => { setValue("piscofins_cst", next.piscofins_cst, { shouldDirty: true }); setValue("tp_ret_pis_cofins", next.tp_ret_pis_cofins, { shouldDirty: true }); setValue("destacar_ibscbs", next.destacar_ibscbs, { shouldDirty: true }); setValue("ibscbs_cst", next.ibscbs_cst, { shouldDirty: true }); setValue("ibscbs_cclasstrib", next.ibscbs_cclasstrib, { shouldDirty: true }); setValue("ibscbs_cindop", next.ibscbs_cindop, { shouldDirty: true }); }}/></div><h3 className="client-subheading">Tributos aproximados · Lei 12.741/2012</h3><div className="client-grid rates-grid">{text("aliquota_federal", "Federal (%)", { max: 10, placeholder: "0,00" })}{text("aliquota_estadual", "Estadual (%)", { max: 10, placeholder: "0,00" })}{text("aliquota_municipal", "Municipal (%)", { max: 10, placeholder: "0,00" })}</div><p className="section-note rate-total">Total: {new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 4 }).format(total)}%</p>
        <div className="field"><label htmlFor="descricao_modelo">Modelo da descrição do serviço *</label><Textarea id="descricao_modelo" rows={4} maxLength={2000} {...register("descricao_modelo")} aria-invalid={Boolean(errors.descricao_modelo)} aria-describedby="descricao-help"/>{errors.descricao_modelo && <p className="field-error">{errors.descricao_modelo.message}</p>}<p id="descricao-help" className="section-note">{"Marcadores: {mes} {ano} {aluno} {servico} {valor_tributos} {aliquota}. O valor dos tributos é calculado nota a nota."}</p></div>
        <div className="description-example"><strong>Exemplo · serviço de R$ 1.000,00</strong><p>{exemploDescricao(model, total, new Date())}</p></div>
      </section>
      <section className="client-section" aria-labelledby="emissao-heading"><div className="client-section-title"><FileDigit/><h2 id="emissao-heading">Emissão</h2></div><div className="client-grid emission-grid">{text("serie_dps", "Série da DPS", { required: true, max: 5 })}{text("proximo_numero_dps", "Próximo número da DPS", { required: true, max: 10 })}</div><p className="section-note">Não use 70000 a 79999, que é a faixa do emissor web</p></section>
    </fieldset></form>
    <ClienteCertificado {...(cliente ? { id: cliente.id } : {})} certificado={dados?.certificado ?? null} refresh={refresh}/>
    {cliente && <ClienteProducao cliente={cliente} certificado={dados?.certificado ?? null} teste={dados?.teste ?? null} dirty={isDirty || busy} refresh={refresh}/>} 
    <footer className="client-actions"><Button variant="outline" asChild><Link to="/clientes">Cancelar</Link></Button><Button form="cliente-form" type="submit" disabled={busy}><Save/>{busy ? "Salvando…" : "Salvar cliente"}</Button></footer>
    <AlertDialog open={Boolean(pending)} onOpenChange={open => { if (!open) setPending(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Voltar para homologação?</AlertDialogTitle><AlertDialogDescription>Você alterou a tributação de um cliente liberado para produção. Ao salvar, ele voltará para homologação e precisará ser liberado novamente.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => { if (pending) void persist(pending, true); }}>Confirmar e salvar</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </div>;
}