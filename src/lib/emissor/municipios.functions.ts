import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Only public geographic reference data; failure leaves the stored IBGE code visible.
export const getMunicipios = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async (): Promise<Record<string, string>> => {
  try {
    const response = await fetch("https://servicodados.ibge.gov.br/api/v1/localidades/municipios?orderBy=nome", { signal: AbortSignal.timeout(8000) });
    if (!response.ok) return {};
    const rows = z.array(z.object({ id: z.number().int().min(1000000).max(9999999), nome: z.string().min(1).max(150) })).parse(await response.json());
    return Object.fromEntries(rows.map(row => [String(row.id), row.nome]));
  } catch { return {}; }
});