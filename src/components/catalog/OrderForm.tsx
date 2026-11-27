import { format } from "date-fns";
import { es as esDateFns } from "date-fns/locale";
import { CalendarIcon, MessageCircle } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { type ReactNode, useState } from "react";
import { es } from "react-day-picker/locale";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  buildOrderMessage,
  buildWhatsAppUrl,
  type CartLine,
  createOrderSchema,
  FILLINGS,
  formatTime12,
  minDeliveryDate,
  TIME_SLOTS,
} from "@/lib/order";
import type { WebOrder } from "@/lib/orders";
import { submitWebOrder } from "@/lib/orders.functions";
import { useSiteSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";

type FormState = {
  name: string;
  phone: string;
  address: string;
  references: string;
  date: Date | undefined;
  time: string;
  filling: string;
  giftNote: string;
};

type Errors = Partial<Record<keyof FormState, string>>;

const initial: FormState = {
  name: "",
  phone: "",
  address: "",
  references: "",
  date: undefined,
  time: "",
  filling: "",
  giftNote: "",
};

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="font-display text-sm font-medium text-chocolate">
        {label} {hint && <span className="font-sans text-xs font-normal text-muted-foreground">({hint})</span>}
      </Label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-xs font-semibold text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

const inputClass = "h-12 rounded-2xl bg-card text-base";

export function OrderForm({ lines, orderTitle }: { lines: CartLine[]; orderTitle?: string }) {
  const [form, setForm] = useState<FormState>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [dateOpen, setDateOpen] = useState(false);
  const [pendingMessage, setPendingMessage] = useState<string | null>(null);
  const [pendingOrder, setPendingOrder] = useState<WebOrder | null>(null);
  const settings = useSiteSettings();
  const saveOrder = useServerFn(submitWebOrder);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = createOrderSchema(new Date()).safeParse(form);

    if (!result.success) {
      const next: Errors = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0] as keyof FormState;
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      toast.error("Revisa los datos de entrega", { description: "Hay campos por completar." });
      const first = Object.keys(next)[0];
      document.getElementById(`field-${first}`)?.focus();
      if (lines.length > 0) return;
    }

    if (lines.length === 0) {
      toast.error("Tu pedido está vacío", { description: "Agrega al menos un producto del catálogo." });
      document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth" });
      return;
    }

    if (!result.success) return;

    const d = result.data;
    setPendingOrder({
      name: d.name, phone: d.phone, address: d.address, references: d.references,
      date: format(d.date, "yyyy-MM-dd"), time: d.time, filling: d.filling, giftNote: d.giftNote,
      title: orderTitle ?? "Pedido Navideño Chococeres",
      items: lines.map((l) => ({ name: l.product.name, quantity: l.quantity, price: l.product.price })),
    });
    setPendingMessage(buildOrderMessage(d, lines, orderTitle));
  };

  const confirmOrder = () => {
    if (!pendingMessage) return;
    window.open(buildWhatsAppUrl(pendingMessage, settings.whatsapp_number), "_blank", "noopener,noreferrer");
    if (pendingOrder) saveOrder({ data: pendingOrder }).catch(() => undefined);
    setPendingMessage(null);
    setPendingOrder(null);
  };

  const minDate = minDeliveryDate();

  return (
    <>
    <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-3xl border border-border bg-card p-5 shadow-card">
      <h2 className="text-xl font-semibold text-chocolate">Datos de entrega</h2>

      <Field id="field-name" label="Nombre" hint="opcional" error={errors.name}>
        <Input
          id="field-name"
          autoComplete="name"
          placeholder="¿A nombre de quién?"
          maxLength={60}
          value={form.name}
          onChange={(e) => set("name", e.target.value)}
          className={inputClass}
        />
      </Field>

      <Field id="field-phone" label="Teléfono de contacto" error={errors.phone}>
        <Input
          id="field-phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="300 123 4567"
          maxLength={16}
          value={form.phone}
          onChange={(e) => set("phone", e.target.value)}
          aria-invalid={!!errors.phone}
          className={inputClass}
        />
      </Field>

      <Field id="field-address" label="Dirección de entrega" error={errors.address}>
        <Input
          id="field-address"
          autoComplete="street-address"
          placeholder="Calle 10 # 5-20, barrio..."
          maxLength={150}
          value={form.address}
          onChange={(e) => set("address", e.target.value)}
          aria-invalid={!!errors.address}
          className={inputClass}
        />
      </Field>

      <Field id="field-references" label="Referencias del lugar" error={errors.references}>
        <Textarea
          id="field-references"
          placeholder="Casa blanca de dos pisos, portón café, frente al parque..."
          maxLength={200}
          rows={2}
          value={form.references}
          onChange={(e) => set("references", e.target.value)}
          aria-invalid={!!errors.references}
          className="rounded-2xl bg-card text-base"
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field id="field-date" label="Fecha" error={errors.date}>
          <Popover open={dateOpen} onOpenChange={setDateOpen}>
            <PopoverTrigger asChild>
              <Button
                id="field-date"
                type="button"
                variant="outline"
                aria-invalid={!!errors.date}
                className={cn(
                  inputClass,
                  "w-full justify-start border-input px-3 font-normal",
                  !form.date && "text-muted-foreground",
                )}
              >
                <CalendarIcon className="text-primary" />
                {form.date ? format(form.date, "d MMM yyyy", { locale: esDateFns }) : "Elegir"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                locale={es}
                selected={form.date}
                defaultMonth={form.date ?? minDate}
                onSelect={(d) => {
                  set("date", d);
                  setDateOpen(false);
                }}
                disabled={{ before: minDate }}
                className="pointer-events-auto p-3"
              />
            </PopoverContent>
          </Popover>
        </Field>

        <Field id="field-time" label="Hora aprox." error={errors.time}>
          <Select value={form.time} onValueChange={(v) => set("time", v)}>
            <SelectTrigger id="field-time" aria-invalid={!!errors.time} className={cn(inputClass, "w-full")}>
              <SelectValue placeholder="Elegir" />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {TIME_SLOTS.map((t) => (
                <SelectItem key={t} value={t}>
                  {formatTime12(t)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
      <p className="-mt-2 text-xs text-muted-foreground">Recibimos pedidos con al menos 1 día de anticipación.</p>

      <Field id="field-filling" label="Relleno o color específico" hint="opcional" error={errors.filling}>
        <Select value={form.filling} onValueChange={(v) => set("filling", v === "ninguno" ? "" : v)}>
          <SelectTrigger id="field-filling" aria-invalid={!!errors.filling} className={cn(inputClass, "w-full")}>
            <SelectValue placeholder="Elegir" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ninguno">Sin preferencia</SelectItem>
            {FILLINGS.map((f) => (
              <SelectItem key={f} value={f}>
                {f}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field id="field-giftNote" label="Nota para la tarjeta de regalo" hint="opcional" error={errors.giftNote}>
        <Textarea
          id="field-giftNote"
          placeholder="Ej: ¡Feliz Navidad, mamá! Te quiero mucho. (También puedes escribir aquí la frase para tu chocolate)"
          maxLength={200}
          rows={2}
          value={form.giftNote}
          onChange={(e) => set("giftNote", e.target.value)}
          className="rounded-2xl bg-card text-base"
        />
      </Field>

      <Button type="submit" variant="festive" size="xl" className="w-full">
        <MessageCircle className="!size-5" /> Enviar pedido por WhatsApp
      </Button>
      <p className="text-center text-xs font-semibold text-muted-foreground">
        Se abrirá WhatsApp con tu pedido listo. Solo tienes que darle enviar.
      </p>
    </form>

    <AlertDialog open={pendingMessage !== null} onOpenChange={(open) => !open && setPendingMessage(null)}>
      <AlertDialogContent className="rounded-3xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display text-chocolate">¡Casi listo tu pedido!</AlertDialogTitle>
          <AlertDialogDescription className="text-base">
            Para hacer la <strong>reserva de tu pedido</strong> debes pagar el <strong>50%</strong> del total y
            enviarnos el <strong>comprobante por WhatsApp</strong>.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction
            onClick={confirmOrder}
            className="h-12 w-full rounded-2xl bg-primary font-display text-base font-semibold text-primary-foreground hover:bg-primary/90"
          >
            <MessageCircle className="!size-5" /> Entendido, enviar pedido
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
}
