export const meses = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
export function montarDescricao(modelo: string, mes: number, ano: number, aluno: string, valor: number, aliquota: number) {
  const valores: Record<string, string> = {
    mes: meses[mes - 1] ?? "—", ano: String(ano), aluno: aluno.trim() ? ` - Aluno: ${aluno.trim()}` : "",
    valor_tributos: (valor * aliquota / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    aliquota: aliquota.toLocaleString("pt-BR", { maximumFractionDigits: 4 }),
  };
  return modelo.replace(/\{(mes|ano|aluno|valor_tributos|aliquota)\}/g, (_, chave: string) => valores[chave] ?? "");
}