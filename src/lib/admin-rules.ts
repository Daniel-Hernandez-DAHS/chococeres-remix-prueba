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
