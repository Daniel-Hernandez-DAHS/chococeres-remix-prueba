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

describe("enlace de restablecimiento", () => {
  it("solo envía enlaces al sitio oficial o a sus vistas previas", async () => {
    const { safeOrigin } = await import("./admin-rules");
    expect(safeOrigin("https://chococeres.lovable.app")).toBe("https://chococeres.lovable.app");
    expect(safeOrigin("https://evil.example.com")).toBe("https://chococeres.lovable.app");
    expect(safeOrigin("https://id-preview--2f9b9671-2664-43b7-83a2-adc2571e43d2.lovable.app")).toBe("https://id-preview--2f9b9671-2664-43b7-83a2-adc2571e43d2.lovable.app");
    expect(safeOrigin("https://id-preview--45806d94-34d7-4590-92b5-99d018e8fd48.lovable.app")).toBe("https://id-preview--45806d94-34d7-4590-92b5-99d018e8fd48.lovable.app");
  });
});
