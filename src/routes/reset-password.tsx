import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { type FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";

import { BrandMark } from "@/components/catalog/BrandMark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { MIN_PASSWORD_LENGTH } from "@/lib/admin-rules";

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Nueva contraseña | Chococeres" },
      { name: "description", content: "Crea una nueva contraseña para el panel de Chococeres." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Nueva contraseña | Chococeres" },
      { property: "og:description", content: "Crea una nueva contraseña para el panel de Chococeres." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) setReady(true);
    });
    supabase.auth.getSession().then(({ data }) => data.session && setReady(true));
    return () => data.subscription.unsubscribe();
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password.length < MIN_PASSWORD_LENGTH) { toast.error(`Mínimo ${MIN_PASSWORD_LENGTH} caracteres`); return; }
    if (password !== confirm) { toast.error("Las contraseñas no coinciden"); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { toast.error("No se pudo cambiar. Pide un enlace nuevo."); return; }
    toast.success("Contraseña actualizada");
    navigate({ to: "/chocoadmin", replace: true });
  }

  return (
    <div className="min-h-screen bg-background px-5 py-10">
      <div className="mx-auto max-w-md">
        <div className="mb-6 flex justify-center"><BrandMark /></div>
        {!ready ? (
          <p className="rounded-3xl bg-card p-6 text-center text-muted-foreground shadow-card">
            Abre esta página desde el enlace que te llegó al correo.
          </p>
        ) : (
          <form onSubmit={submit} className="space-y-4 rounded-3xl bg-card p-6 shadow-card">
            <h1 className="text-center text-2xl font-semibold text-chocolate">Nueva contraseña</h1>
            <div className="space-y-1.5">
              <Label htmlFor="np">Nueva contraseña</Label>
              <Input id="np" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="np2">Repite la contraseña</Label>
              <Input id="np2" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
            <Button type="submit" className="w-full" disabled={busy}>Guardar contraseña</Button>
          </form>
        )}
      </div>
    </div>
  );
}
