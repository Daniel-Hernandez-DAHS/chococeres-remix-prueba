import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { newAdminSchema, safeOrigin, SUPER_ADMIN_USERNAME } from "@/lib/admin-rules";
import { publicAuthClient, resolveLoginEmail } from "@/lib/admin.server";

/** Sign in with username or email. Returns session tokens for the browser to store. */
export const signInWithLogin = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ login: z.string().min(1).max(200), password: z.string().min(1).max(200) }).parse(input))
  .handler(async ({ data }) => {
    const email = await resolveLoginEmail(data.login);
    if (!email) return { ok: false as const };
    const { data: res, error } = await publicAuthClient().auth.signInWithPassword({ email, password: data.password });
    if (error || !res.session) return { ok: false as const };
    return { ok: true as const, access_token: res.session.access_token, refresh_token: res.session.refresh_token };
  });

/** Sends the reset link to the account's email. Always answers ok so accounts can't be guessed. */
export const requestPasswordReset = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ login: z.string().min(1).max(200), origin: z.string().url() }).parse(input))
  .handler(async ({ data }) => {
    const email = await resolveLoginEmail(data.login);
    if (email) {
      const { error } = await publicAuthClient().auth.resetPasswordForEmail(email, {
        redirectTo: `${safeOrigin(data.origin)}/reset-password`,
      });
      if (error) console.error("password reset failed", error.message);
    }
    return { ok: true };
  });

async function assertSuperAdmin(context: { supabase: any; userId: string }) {
  const { data } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "super_admin" });
  if (!data) throw new Error("Solo la cuenta super admin puede hacer esto");
}

export type AdminAccount = { id: string; username: string; email: string; superAdmin: boolean; createdAt: string };

export const listAdmins = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AdminAccount[]> => {
    await assertSuperAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: roles } = await supabaseAdmin.from("user_roles").select("user_id, role");
    const { data: profiles } = await supabaseAdmin.from("profiles").select("id, username, created_at");
    const ids = [...new Set((roles ?? []).map((r) => r.user_id))];
    const accounts: AdminAccount[] = [];
    for (const id of ids) {
      const { data } = await supabaseAdmin.auth.admin.getUserById(id);
      const profile = profiles?.find((p) => p.id === id);
      accounts.push({
        id,
        username: profile?.username ?? "",
        email: data.user?.email ?? "",
        superAdmin: !!roles?.some((r) => r.user_id === id && r.role === "super_admin"),
        createdAt: profile?.created_at ?? data.user?.created_at ?? "",
      });
    }
    return accounts.sort((a, b) => Number(b.superAdmin) - Number(a.superAdmin) || a.createdAt.localeCompare(b.createdAt));
  });

export const createAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => newAdminSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context);
    if (data.username === SUPER_ADMIN_USERNAME) return { ok: false as const, error: "Ese usuario ya existe" };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: taken } = await supabaseAdmin.from("profiles").select("id").eq("username", data.username).maybeSingle();
    if (taken) return { ok: false as const, error: "Ese usuario ya existe" };
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
    });
    if (error || !created.user) {
      console.error("createAdmin failed", error?.message);
      const weak = /weak|pwned|guess/i.test(error?.message ?? "");
      return {
        ok: false as const,
        error: weak
          ? "Esa contraseña es muy fácil de adivinar. Elige otra más segura."
          : "No se pudo crear: puede que el correo ya esté en uso",
      };
    }
    const uid = created.user.id;
    const p = await supabaseAdmin.from("profiles").insert({ id: uid, username: data.username });
    const r = await supabaseAdmin.from("user_roles").insert({ user_id: uid, role: "admin" });
    if (p.error || r.error) {
      await supabaseAdmin.auth.admin.deleteUser(uid);
      return { ok: false as const, error: "No se pudo crear la cuenta" };
    }
    return { ok: true as const };
  });

export const deleteAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context);
    if (data.userId === context.userId) return { ok: false as const, error: "No puedes eliminar tu propia cuenta" };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: isSuper } = await supabaseAdmin
      .from("user_roles").select("id").eq("user_id", data.userId).eq("role", "super_admin").maybeSingle();
    if (isSuper) return { ok: false as const, error: "La cuenta super admin no se puede eliminar" };
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.userId);
    if (error) return { ok: false as const, error: "No se pudo eliminar" };
    return { ok: true as const };
  });
