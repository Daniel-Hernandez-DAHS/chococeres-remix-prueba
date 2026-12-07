export const DRIP_STYLES = [
  { value: "organico", label: "Chorreado clásico" },
  { value: "definidas", label: "Gotas definidas" },
  { value: "ondas", label: "Ondas suaves" },
  { value: "sutiles", label: "Gotas sutiles" },
] as const;

export type PredefinedDripStyle = (typeof DRIP_STYLES)[number]["value"];
export type DripStyle = PredefinedDripStyle | "personalizado";

export const MAX_DRIP_BYTES = 300 * 1024;

export function normalizeDripStyle(value: string): DripStyle {
  return [...DRIP_STYLES.map((style) => style.value), "personalizado"].includes(value as DripStyle)
    ? (value as DripStyle)
    : "organico";
}

export function dripFileExtension(file: Pick<File, "name" | "type">): "png" | "svg" | null {
  const extension = file.name.toLowerCase().split(".").pop();
  if (file.type === "image/png" || (!file.type && extension === "png")) return "png";
  if (file.type === "image/svg+xml" || (!file.type && extension === "svg")) return "svg";
  return null;
}

export function validateDripFile(file: Pick<File, "name" | "type" | "size">): string | null {
  if (!dripFileExtension(file)) return "Usa una imagen PNG con transparencia o un archivo SVG";
  if (file.size > MAX_DRIP_BYTES) return "El diseño pesa más de 300 KB. Comprímelo e inténtalo de nuevo";
  return null;
}
