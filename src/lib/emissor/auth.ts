import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export async function authenticatedUser(): Promise<User | null> {
  const { data, error } = await supabase.auth.getUser();
  return error ? null : data.user;
}
export function authErrorMessage(error: { code?: string | undefined; message: string }, recovery = false) {
  if (error.code === "invalid_credentials") return "E-mail ou senha incorretos.";
  if (error.code === "email_not_confirmed") return "Confirme o e-mail da conta antes de entrar.";
  if (error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit") return "Muitas tentativas. Aguarde alguns minutos e tente novamente.";
  return recovery ? "Não foi possível enviar o link. Tente novamente em instantes." : "Não foi possível entrar. Verifique sua conexão e tente novamente.";
}
