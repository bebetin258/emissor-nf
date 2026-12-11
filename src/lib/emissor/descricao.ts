export const meses = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
export function montarDescricao(modelo: string, mes: number, ano: number, aluno: string, valor: number, aliquota: number, servico = "") {
  const valores: Record<string, string> = {
    mes: meses[mes - 1] ?? "—", ano: String(ano), aluno: aluno.trim() ? ` - Aluno: ${aluno.trim()}` : "",
    valor_tributos: (valor * aliquota / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    aliquota: aliquota.toLocaleString("pt-BR", { maximumFractionDigits: 4 }),
  };
  const sv = servico.trim() ? ` - Serviço: ${servico.trim()}` : "";
  valores["servico"] = sv;
  const texto = modelo.replace(/\{(mes|ano|aluno|servico|valor_tributos|aliquota)\}/g, (_, chave: string) => valores[chave] ?? "");
  return modelo.includes("{servico}") ? texto : inserirServico(texto, sv);
}
export function inserirServico(texto: string, sv: string) {
  if (!sv) return texto;
  const i = texto.indexOf("OBS");
  return i >= 0 ? `${texto.slice(0, i).trimEnd()}${sv} ${texto.slice(i)}` : `${texto}${sv}`;
}
export function descricaoDaColuna(texto: string, valor: number, aliquota: number, servico = "") {
  const corte = /(OBS:?\s*)?Lei\s*12\.?741/i.exec(texto);
  const base = (corte ? texto.slice(0, corte.index) : texto).trim();
  const sv = servico.trim() ? ` - Serviço: ${servico.trim()}` : "";
  const fmt = (n: number, d: Intl.NumberFormatOptions) => n.toLocaleString("pt-BR", d);
  return `${base}${sv} OBS: Lei 12741/2012 valor aproximado tributos R$ ${fmt(valor * aliquota / 100, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} aliquota ${fmt(aliquota, { maximumFractionDigits: 4 })}%`;
}