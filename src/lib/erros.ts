// Converte erros técnicos (Postgres, Supabase, rede) em mensagens curtas e seguras.
// Nunca devolve nome de tabela, coluna, política, função ou trecho de SQL ao usuário.
type ErroLike = { message?: string; code?: string; status?: number } | null | undefined;

const GENERICA = "Não foi possível concluir a ação. Tente novamente.";

export function msgErro(err: unknown, padrao: string = GENERICA): string {
  const e = (err ?? {}) as ErroLike;
  const code = String(e?.code ?? "");
  const msg = String(e?.message ?? "");
  const baixa = msg.toLowerCase();

  // Mensagens escritas por nós no banco (RAISE EXCEPTION em português): seguras para exibir.
  if (
    (code === "54000" || code === "P0001" || code === "22023") &&
    msg &&
    msg.length < 200 &&
    !/\b(relation|column|function|constraint|policy|schema)\b/i.test(msg)
  ) {
    return msg;
  }
  if (
    code === "42501" ||
    baixa.includes("row-level security") ||
    baixa.includes("permission denied")
  ) {
    return "Você não tem permissão para realizar esta ação.";
  }
  if (code === "23505" || baixa.includes("duplicate key")) return "Este registro já existe.";
  if (code === "23503") return "Este registro está vinculado a outros dados.";
  if (code.startsWith("23") || code.startsWith("22"))
    return "Dados inválidos. Revise os campos e tente novamente.";
  if (baixa.includes("invalid login credentials")) return "E-mail ou senha incorretos.";
  if (baixa.includes("email not confirmed")) return "Confirme seu e-mail antes de entrar.";
  if (baixa.includes("already registered") || baixa.includes("already been registered")) {
    return "Não foi possível concluir o cadastro. Verifique os dados ou tente entrar.";
  }
  if (baixa.includes("rate limit") || baixa.includes("too many") || e?.status === 429) {
    return "Muitas tentativas. Aguarde alguns minutos e tente novamente.";
  }
  if (baixa.includes("password") && (baixa.includes("weak") || baixa.includes("least"))) {
    return "Senha fraca. Use pelo menos 8 caracteres, misturando letras e números.";
  }
  if (
    baixa.includes("payload too large") ||
    baixa.includes("exceeded the maximum") ||
    e?.status === 413
  ) {
    return "Arquivo muito grande.";
  }
  if (baixa.includes("mime type") || baixa.includes("not supported"))
    return "Tipo de arquivo não permitido.";
  if (baixa.includes("failed to fetch") || baixa.includes("network"))
    return "Sem conexão. Verifique a internet.";
  return padrao;
}
