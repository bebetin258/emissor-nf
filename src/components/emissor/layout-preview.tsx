import { previaNota, type PreviewField } from "@/lib/emissor/layout-preview";
import type { LayoutForm, Prestador } from "@/lib/emissor/layouts";
function Field({ field }: { field: PreviewField }) {
  return <div className="nfse-field"><dt>{field.label}</dt><dd>{field.value}</dd><span className={`origin origin-${field.origem}`}>{field.detalhe}</span></div>;
}
export function LayoutPreview({ form, cliente, exemplo, arquivo, municipio, referencia }: { form: LayoutForm; cliente: Prestador; exemplo: Record<string, string>; arquivo: string; municipio: string; referencia: { mes: number; ano: number } }) {
  const preview = previaNota(form, cliente, exemplo, arquivo, municipio, referencia);
  return <aside className="layout-preview"><h2>Prévia da nota</h2><p className="section-note">Montada com a primeira linha de dados da planilha. Muda na hora conforme você escolhe.</p>
    <div className="origin-legend"><span className="origin origin-planilha">Planilha</span><span className="origin origin-cadastro">Cadastro do cliente</span><span className="origin origin-calculado">Calculado</span><span className="origin origin-falta">Falta mapear</span><span className="origin origin-opcional">Opcional</span></div>
    <article className="nfse-paper"><header className="nfse-heading"><div><h3>NFS-e · Nota Fiscal de Serviço</h3><p>Prévia, sem valor fiscal</p></div><span className="danfse">DANFSe</span></header>
      <dl className="nfse-top">{preview.topo.map(f => <Field key={f.label} field={f}/>)}</dl>
      {([["PRESTADOR (quem emite)", preview.prestador], ["TOMADOR (quem paga)", preview.tomador], ["SERVIÇO", preview.servico], ["VALORES", preview.valores]] as const).map(([title, fields]) => <section className="nfse-section" key={title}><h4>{title}</h4><dl>{fields.map(f => <Field key={f.label} field={f}/>)}</dl></section>)}
    </article></aside>;
}