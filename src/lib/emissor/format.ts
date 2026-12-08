export const moeda = (valor: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
export function dataHora(valor: string) {
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(data);
}
export function competencia(valor: string) {
  const match = /^(\d{4})-(\d{2})/.exec(valor);
  return match ? `${match[2]}/${match[1]}` : valor;
}
export function documento(valor: string) {
  const digitos = valor.replace(/\D/g, "");
  if (digitos.length === 11) return digitos.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  if (digitos.length === 14) return digitos.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
  return digitos;
}
export const statusLote: Record<string, string> = {
  validando: "Validando", aguardando_aprovacao: "Aguardando aprovação", na_fila: "Na fila", emitindo: "Emitindo", concluido: "Concluído", erro: "Erro", cancelado: "Cancelado",
};
export const ambienteNome = (valor: string) => valor === "producao" ? "Produção" : "Homologação";
