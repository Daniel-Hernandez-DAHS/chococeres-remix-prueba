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
const OFFICIAL_HOSTS = ["chococeres.lovable.app", "chococeres-holiday-order-house.lovable.app"];
/** Original project and this test remix: their previews may receive reset links. */
const PROJECT_IDS = ["2f9b9671-2664-43b7-83a2-adc2571e43d2", "45806d94-34d7-4590-92b5-99d018e8fd48"];
/** Only the official site, this project's previews or local dev may receive reset links. */
export function safeOrigin(origin: string): string {
  try {
    const u = new URL(origin);
    const host = u.hostname.toLowerCase();
    const ok =
      (u.protocol === "https:" &&
        (OFFICIAL_HOSTS.includes(host) ||
          PROJECT_IDS.some((id) => host.endsWith(`--${id}.lovable.app`) || host === `${id}.lovable.app` || host === `${id}.lovableproject.com`))) ||
      host === "localhost";
    return ok ? u.origin : OFFICIAL_ORIGIN;
  } catch {
    return OFFICIAL_ORIGIN;
  }
}

