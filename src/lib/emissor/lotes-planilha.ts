import type { LayoutForm } from "./layouts";
import { extrairColunas } from "./layouts";
import { lerPlanilha } from "./planilha";
import type { LinhaPlanilha, LinhaValidada } from "./lotes";
export async function lerLinhasLote(buffer: ArrayBuffer, layout: LayoutForm): Promise<LinhaPlanilha[]> {
  const book = await lerPlanilha(buffer); const aba = layout.aba ?? book.SheetNames[0];
  const sheet = aba ? book.Sheets[aba] : undefined;
  if (!sheet) throw new Error(`A aba '${layout.aba ?? "primeira"}' não foi encontrada na planilha.`);
  const XLSX = await import("xlsx");
  const rows = XLSX.utils.sheet_to_json<(string | number | boolean | Date | null)[]>(sheet, { header: 1, raw: true, defval: null, blankrows: true, range: 0 });
  const header = (rows[layout.linha_cabecalho - 1] ?? []).map(v => String(v ?? ""));
  const { colunas } = extrairColunas([header], 1);
  const usadas = Object.keys(layout.mapeamento).filter(c => layout.mapeamento[c] !== "ignorar");
  usadas.push(layout.coluna_identificador); if (layout.regras.pendencia_se.ativo) usadas.push(layout.regras.pendencia_se.coluna);
  const missing = usadas.filter(c => !colunas.includes(c));
  if (missing.length) throw new Error(`Colunas não encontradas: ${[...new Set(missing)].join(", ")}. Confira o layout e o cabeçalho.`);
  return rows.slice(layout.linha_cabecalho).map((cells, i) => ({ linha_planilha: layout.linha_cabecalho + 1 + i,
    celulas: Object.fromEntries(colunas.map((c, index) => { const value = cells[index] ?? null; return [c, value instanceof Date ? `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}` : value]; }))
  })).filter(r => Object.values(r.celulas).some(v => v !== null && String(v).trim() !== ""));
}
export async function baixarPendencias(rows: LinhaValidada[]) {
  const XLSX = await import("xlsx");
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(rows.filter(r => r.status === "pendencia").map(r => ({ Linha: r.linha_planilha, "CPF/CNPJ": r.tomador_documento, Tomador: r.tomador_nome, Valor: r.valor, Motivo: r.mensagem }))), "Pendências");
  XLSX.writeFile(book, "pendencias.xlsx");
}