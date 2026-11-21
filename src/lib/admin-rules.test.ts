import { describe, expect, it } from "vitest";

import { newAdminSchema, SUPER_ADMIN_USERNAME, usernameSchema } from "./admin-rules";

describe("cuentas de administración", () => {
  it("la cuenta super admin se llama superchoco", () => {
    expect(SUPER_ADMIN_USERNAME).toBe("superchoco");
  });

  it("el usuario se guarda en minúsculas y sin espacios", () => {
    expect(usernameSchema.parse("  Ventas ")).toBe("ventas");
    expect(usernameSchema.safeParse("mi usuario").success).toBe(false);
  });

  it("una cuenta admin necesita correo válido para restablecer la contraseña", () => {
    expect(newAdminSchema.safeParse({ username: "ventas", email: "no-es-correo", password: "12345678" }).success).toBe(false);
  });

  it("la contraseña debe tener al menos 8 caracteres", () => {
    expect(newAdminSchema.safeParse({ username: "ventas", email: "v@chococeres.co", password: "1234567" }).success).toBe(false);
    expect(newAdminSchema.safeParse({ username: "ventas", email: "v@chococeres.co", password: "12345678" }).success).toBe(true);
  });
});
