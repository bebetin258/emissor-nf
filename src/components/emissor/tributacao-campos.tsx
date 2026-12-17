import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cindopOpcoes, ibscbsOpcoes, pisCofinsOpcoes, retencaoOpcoes, type TributacaoBaseForm } from "@/lib/emissor/tributacao";

type Erros = Partial<Record<keyof TributacaoBaseForm, string>>;
function TaxSelect({ id, label, value, options, onChange, disabled, error }: { id: string; label: string; value: string; options: [string, string][]; onChange: (value: string) => void; disabled: boolean; error?: string }) {
  return <div className="field"><label htmlFor={id}>{label}</label><Select value={value} onValueChange={onChange} disabled={disabled}><SelectTrigger id={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined}><SelectValue/></SelectTrigger><SelectContent>{options.map(([v, title]) => <SelectItem key={v} value={v}>{title}</SelectItem>)}</SelectContent></Select>{error && <p className="field-error" id={`${id}-error`}>{error}</p>}</div>;
}
function CindOpSelect({ id, value, onChange, disabled, error }: { id: string; value: string; onChange: (value: string) => void; disabled: boolean; error?: string }) {
  const conhecido = cindopOpcoes.some(opcao => opcao.codigo === value);
  const [outro, setOutro] = useState(!conhecido && Boolean(value));
  const mostrarOutro = outro || (!conhecido && Boolean(value));
  const descricao = `${id}-help${error ? ` ${id}-error` : ""}`;
  return <div className="field"><label htmlFor={id}>Onde o serviço é prestado</label><Select value={mostrarOutro ? "outro" : conhecido ? value : ""} disabled={disabled} onValueChange={next => {
    if (next === "outro") { setOutro(true); if (conhecido) onChange(""); }
    else { setOutro(false); onChange(next); }
  }}><SelectTrigger id={id} aria-invalid={Boolean(error)} aria-describedby={descricao}><SelectValue placeholder="Selecione"/></SelectTrigger><SelectContent>{cindopOpcoes.map(opcao => <SelectItem key={opcao.codigo} value={opcao.codigo}>{opcao.codigo} - {opcao.descricao}</SelectItem>)}<SelectItem value="outro">Outro código - digitar um código que não está na lista</SelectItem></SelectContent></Select>
    <p className="section-note" id={`${id}-help`}>Na dúvida, confirme com o contador.</p>
    {mostrarOutro && <div className="cindop-custom"><label htmlFor={`${id}-outro`}>Digite o código de 6 dígitos</label><Input id={`${id}-outro`} value={conhecido ? "" : value} inputMode="numeric" maxLength={6} placeholder="000000" disabled={disabled} aria-invalid={Boolean(error)} aria-describedby={descricao} onChange={e => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}/></div>}
    {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
  </div>;
}
export function TributacaoCampos({ value, onChange, disabled = false, prefix, erros = {} }: { value: TributacaoBaseForm; onChange: (value: TributacaoBaseForm) => void; disabled?: boolean; prefix: string; erros?: Erros }) {
  const update = <K extends keyof TributacaoBaseForm>(key: K, next: TributacaoBaseForm[K]) => onChange({ ...value, [key]: next });
  const cst = (next: string) => { const situacao = next as TributacaoBaseForm["ibscbs_cst"]; onChange({ ...value, ibscbs_cst: situacao, ibscbs_cclasstrib: situacao === "000" ? "000001" : value.ibscbs_cst === "000" ? "" : value.ibscbs_cclasstrib }); };
  return <div className="tax-fields">
    <div className="client-grid">
      <TaxSelect id={`${prefix}-piscofins`} label="PIS/COFINS" value={value.piscofins_cst} options={pisCofinsOpcoes} onChange={v => update("piscofins_cst", v as TributacaoBaseForm["piscofins_cst"])} disabled={disabled} {...(erros.piscofins_cst ? { error: erros.piscofins_cst } : {})}/>
      <TaxSelect id={`${prefix}-retencao`} label="Retenção de PIS/COFINS/CSLL" value={value.tp_ret_pis_cofins} options={retencaoOpcoes} onChange={v => update("tp_ret_pis_cofins", v as TributacaoBaseForm["tp_ret_pis_cofins"])} disabled={disabled} {...(erros.tp_ret_pis_cofins ? { error: erros.tp_ret_pis_cofins } : {})}/>
    </div>
    <div className="tax-switch"><Switch id={`${prefix}-destacar`} checked={value.destacar_ibscbs} disabled={disabled} onCheckedChange={checked => onChange(checked ? { ...value, destacar_ibscbs: true } : { ...value, destacar_ibscbs: false, ibscbs_cst: "000", ibscbs_cclasstrib: "000001", ibscbs_cindop: "" })}/><label htmlFor={`${prefix}-destacar`}>Destacar IBS e CBS na nota</label></div>
    {value.destacar_ibscbs && <div className="tax-ibscbs">
      <div className="client-grid">
        <TaxSelect id={`${prefix}-situacao`} label="Situação do IBS/CBS" value={value.ibscbs_cst} options={ibscbsOpcoes} onChange={cst} disabled={disabled} {...(erros.ibscbs_cst ? { error: erros.ibscbs_cst } : {})}/>
        {(value.ibscbs_cst === "200" || value.ibscbs_cst === "410") && <div className="field"><label htmlFor={`${prefix}-cclasstrib`}>cClassTrib</label><Input id={`${prefix}-cclasstrib`} value={value.ibscbs_cclasstrib} inputMode="numeric" maxLength={6} disabled={disabled} aria-invalid={Boolean(erros.ibscbs_cclasstrib)} onChange={e => update("ibscbs_cclasstrib", e.target.value.replace(/\D/g, "").slice(0, 6))}/>{erros.ibscbs_cclasstrib && <p className="field-error">{erros.ibscbs_cclasstrib}</p>}</div>}
        <CindOpSelect id={`${prefix}-cindop`} value={value.ibscbs_cindop} onChange={v => update("ibscbs_cindop", v)} disabled={disabled} {...(erros.ibscbs_cindop ? { error: erros.ibscbs_cindop } : {})}/>
      </div>
      <p className="section-note">As alíquotas e os valores do IBS e da CBS são calculados pela Sefin na emissão.</p>
    </div>}
  </div>;
}
