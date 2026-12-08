import { extrairColunas } from "./layouts";
import type { WorkBook } from "xlsx";
export async function lerPlanilha(buffer: ArrayBuffer): Promise<WorkBook> {
  const XLSX = await import("xlsx");
  const book = XLSX.read(buffer, { type: "array", cellDates: true, sheetRows: 0 });
  if (!book.SheetNames.length) throw new Error("A planilha não contém abas.");
  return book;
}
export async function exemploDaAba(book: WorkBook, aba: string, linha: number) {
  const sheet = book.Sheets[aba];
  if (!sheet) throw new Error("Aba não encontrada.");
  const XLSX = await import("xlsx");
  const rows = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, raw: false, defval: "", blankrows: true, range: 0 });
  return extrairColunas(rows, linha);
}