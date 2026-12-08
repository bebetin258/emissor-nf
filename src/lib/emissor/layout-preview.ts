import { montarDescricao } from "./descricao";
import { campos, lerCompetencia, numeroBR, type Campo, type LayoutForm, type Prestador } from "./layouts";
import { documento, moeda } from "./format";
import { regimes } from "./clientes";
export type PreviewField = { label: string; value: string; origem: "planilha" | "cadastro" | "calculado" | "falta"; detalhe: string };
export function previaNota(form: LayoutForm, cliente: Prestador, exemplo: Record<string, string>, arquivo: string, municipio: string, referencia: { mes: number; ano: number }) {
  const fromSheet = (campo: Campo): PreviewField => {
    const coluna = Object.keys(form.mapeamento).find(c => form.mapeamento[c] === campo);
    return { label: campos[campo], value: coluna ? exemplo[coluna] || "—" : "—", origem: coluna ? "planilha" : "falta", detalhe: coluna ? `Planilha · coluna ${coluna}` : `Falta mapear: marque a coluna como '${campos[campo]}'` };
  };
  const cadastro = (label: string, value: string): PreviewField => ({ label, value, origem: "cadastro", detalhe: "Cadastro do cliente" });
  const calculated = (label: string, value: string, detalhe = "Calculado"): PreviewField => ({ label, value, origem: "calculado", detalhe });
  const cpf = fromSheet("cpf_cnpj_tomador"); if (cpf.value !== "—") cpf.value = documento(cpf.value);
  const valor = fromSheet("valor"); const amount = numeroBR(valor.value);
  if (amount !== null) valor.value = moeda(amount);
  const compColumn = fromSheet("competencia");
  const comp = form.competencia_origem === "lote" ? referencia : lerCompetencia(form.competencia_origem === "arquivo" ? arquivo : compColumn.value);
  const mm = comp ? `${String(comp.mes).padStart(2, "0")}/${comp.ano}` : "MM/AAAA";
  const competencia = form.competencia_origem === "coluna" ? { ...compColumn, value: comp ? mm : "—" } : calculated("Competência", comp ? mm : "—", form.competencia_origem === "lote" ? "Calculado · exemplo; informada no lote" : "Calculado · nome do arquivo");
  const id = form.coluna_identificador;
  const identificador: PreviewField = { label: "Identificador da nota", value: id && exemplo[id] ? `${exemplo[id]} · ${mm}${form.multiplas_por_identificador ? " · 1ª nota" : ""}` : "—", origem: id ? "planilha" : "falta", detalhe: id ? `Planilha · coluna ${id}` : "Falta mapear: escolha a coluna identificadora" };
  const tributos = calculated("Tributos aproximados (Lei 12.741)", amount !== null ? moeda(amount * cliente.aliquota_tributos_aproximada / 100) : "—");
  let descricao: PreviewField;
  if (form.regras.descricao_origem === "coluna") {
    descricao = fromSheet("descricao");
    if (descricao.value !== "—" && amount !== null) descricao.value += ` OBS: Lei 12.741/2012 valor aproximado tributos ${tributos.value} alíquota ${cliente.aliquota_tributos_aproximada.toLocaleString("pt-BR")}%`;
  } else {
    descricao = calculated("Descrição do serviço", comp && amount !== null ? montarDescricao(cliente.descricao_modelo, comp.mes, comp.ano, fromSheet("aluno").value === "—" ? "" : fromSheet("aluno").value, amount, cliente.aliquota_tributos_aproximada) : "—", "Calculado · modelo do cadastro");
  }
  return { topo: [competencia, identificador], prestador: [cadastro("Razão social", cliente.razao_social), cadastro("CNPJ", documento(cliente.cnpj)), cadastro("Município", `${municipio} · ${cliente.uf}`)],
    tomador: [cpf, fromSheet("nome_tomador"), fromSheet("email_tomador")], servico: [cadastro("Código de tributação", cliente.codigo_tributacao_nacional), descricao],
    valores: [valor, tributos, cadastro("ISS", `${cliente.iss_retido ? "Retido" : "Não retido"} · ${regimes[cliente.regime as keyof typeof regimes] ?? cliente.regime}`)] };
}