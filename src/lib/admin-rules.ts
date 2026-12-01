import { z } from "zod";

export const SUPER_ADMIN_USERNAME = "superchoco";
export const MIN_PASSWORD_LENGTH = 8;

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._-]{3,30}$/, "Usuario de 3 a 30 letras o números, sin espacios");

export const newAdminSchema = z.object({
  username: usernameSchema,
  email: z.string().trim().toLowerCase().email("Correo no válido"),
  password: z.string().min(MIN_PASSWORD_LENGTH, `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`),
});
export type NewAdmin = z.infer<typeof newAdminSchema>;

const OFFICIAL_ORIGIN = "https://chococeres.lovable.app";
/** Only the official site, this project's previews or local dev may receive reset links. */
export function safeOrigin(origin: string): string {
  try {
    const u = new URL(origin);
    const host = u.hostname.toLowerCase();
    const ok =
      (u.protocol === "https:" && (host === "chococeres.lovable.app" || host.endsWith("--2f9b9671-2664-43b7-83a2-adc2571e43d2.lovable.app") || host === "2f9b9671-2664-43b7-83a2-adc2571e43d2.lovableproject.com")) ||
      host === "localhost";
    return ok ? u.origin : OFFICIAL_ORIGIN;
  } catch {
    return OFFICIAL_ORIGIN;
  }
}

