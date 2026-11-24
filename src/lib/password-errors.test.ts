import { describe, expect, it } from "vitest";
import { passwordErrorDetails } from "./password-errors";

describe("causas del error de restablecimiento", () => {
  it("identifica las categorías de caracteres requeridas sin inventar símbolos", () => {
    const result = passwordErrorDetails({ code: "weak_password", reasons: ["characters"], message: "Password should contain at least one character of each: abcdefghijklmnopqrstuvwxyz, ABCDEFGHIJKLMNOPQRSTUVWXYZ, 0123456789" });
    expect(result.kind).toBe("weak");
    expect(result.requirements).toHaveLength(3);
  });
  it("incluye símbolos cuando el servicio los requiere", () => {
    const result = passwordErrorDetails({ code: "weak_password", reasons: ["characters"], message: "Password should contain at least one character of each: abcdefghijklmnopqrstuvwxyz, ABCDEFGHIJKLMNOPQRSTUVWXYZ, 0123456789, !@#$%" });
    expect(result.requirements).toHaveLength(4);
  });
  it("identifica una contraseña filtrada", () => {
    expect(passwordErrorDetails({ code: "weak_password", reasons: ["pwned"] }).kind).toBe("compromised");
  });
  it("distingue repetir la contraseña de un enlace vencido", () => {
    expect(passwordErrorDetails({ code: "same_password" }).kind).toBe("same");
    expect(passwordErrorDetails({ code: "otp_expired" }).kind).toBe("expired");
  });
  it("distingue problemas de conexión y límite de intentos", () => {
    expect(passwordErrorDetails({ name: "AuthRetryableFetchError" }).kind).toBe("network");
    expect(passwordErrorDetails({ status: 429 }).kind).toBe("rate_limit");
  });
  it("no confunde un error desconocido con un enlace vencido", () => {
    expect(passwordErrorDetails({ code: "unexpected_failure" }).kind).toBe("unknown");
  });
});