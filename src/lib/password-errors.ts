import { MIN_PASSWORD_LENGTH } from "./admin-rules";

type PasswordError = { code?: string | undefined; name?: string | undefined; message?: string | undefined; reasons?: readonly string[] | undefined; status?: number | undefined };

export function passwordErrorDetails(error: PasswordError) {
  const message = error.message ?? "";
  const reasons = error.reasons ?? [];
  if (error.code === "weak_password") {
    const requirements: string[] = [];
    if (reasons.includes("length") || /at least \d+ characters/i.test(message)) {
      const minimum = Number(message.match(/at least (\d+) characters/i)?.[1] ?? MIN_PASSWORD_LENGTH);
      requirements.push(`al menos ${minimum} caracteres`);
    }
    if (reasons.includes("characters") || /contain at least one character/i.test(message)) {
      if (message.includes("abcdefghijklmnopqrstuvwxyz")) requirements.push("una letra minúscula (a–z)");
      if (message.includes("ABCDEFGHIJKLMNOPQRSTUVWXYZ")) requirements.push("una letra mayúscula (A–Z)");
      if (message.includes("0123456789")) requirements.push("un número (0–9)");
      if (/[!@#$%&*]/.test(message)) requirements.push("un símbolo (por ejemplo, ! o @)");
    }
    if (reasons.includes("pwned")) return { kind: "compromised", requirements, message: "Esta contraseña es demasiado común o apareció en una filtración. Elige una diferente y evita nombres o secuencias fáciles de adivinar." };
    return { kind: "weak", requirements, message: requirements.length
      ? `Tu contraseña debe tener ${requirements.join(", ")}.`
      : "La contraseña no cumple los requisitos de seguridad. Prueba una más larga que combine mayúsculas, minúsculas, números y símbolos." };
  }
  if (error.code === "same_password") return { kind: "same", message: "La nueva contraseña debe ser diferente de la contraseña anterior." };
  if (["otp_expired", "session_not_found", "session_expired", "refresh_token_not_found", "refresh_token_already_used", "bad_jwt"].includes(error.code ?? "")) {
    return { kind: "expired", message: "El enlace de restablecimiento venció, ya fue usado o la sesión dejó de ser válida. Solicita un nuevo enlace desde el panel." };
  }
  if (error.code === "reauthentication_needed" || /current password required/i.test(message)) return { kind: "reauthentication", message: "Esta sesión requiere verificar tu acceso antes de cambiar la contraseña. Abre el enlace de restablecimiento que recibiste por correo, no el panel de una sesión anterior." };
  if (error.status === 429 || ["over_request_rate_limit", "over_email_send_rate_limit"].includes(error.code ?? "")) return { kind: "rate_limit", message: "Has realizado demasiados intentos. Espera unos minutos y vuelve a intentarlo." };
  if (error.name === "AuthRetryableFetchError" || /failed to fetch|network|fetch failed/i.test(message)) return { kind: "network", message: "No pudimos conectarnos. Revisa tu conexión a internet y vuelve a guardar la contraseña; no necesitas pedir otro enlace." };
  return { kind: "unknown", message: "No pudimos guardar la contraseña en este momento. Inténtalo nuevamente en unos minutos; no es necesario pedir otro enlace por este error." };
}