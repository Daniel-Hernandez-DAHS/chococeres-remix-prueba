import { cn } from "@/lib/utils";

export type DripStyle = "organico" | "ondas";

const PATHS: Record<DripStyle, string> = {
  organico: "M0 0h1440v38c-22 0-30 10-34 30-4 22-14 34-28 34s-22-12-24-34c-2-18-12-26-30-26-24 0-28 14-30 40-2 30-12 46-28 46s-24-16-24-44c0-26-10-40-34-40-20 0-30 8-34 22-4 12-12 18-24 18s-20-8-22-22c-3-16-14-24-36-24-26 0-34 18-36 52-2 26-12 40-26 40s-22-14-24-38c-2-30-14-46-40-50-22-3-38 6-44 26-5 16-14 24-26 24s-20-8-24-26c-4-20-16-30-38-30-24 0-36 14-38 44-2 34-14 52-30 52s-26-16-28-46c-2-28-14-44-38-46-26-2-40 12-44 34-3 18-12 28-24 28s-22-10-24-30c-3-22-16-34-40-34-22 0-34 12-36 36-2 22-10 34-24 34s-22-12-24-34c-2-24-16-38-40-38-26 0-38 18-40 50-2 28-12 44-28 44s-26-16-28-42c-2-30-16-46-42-48-24-2-38 10-42 30-4 18-14 28-26 28s-22-10-26-28c-4-20-18-32-40-32-22 0-34 14-36 38-2 26-12 40-26 40s-24-14-26-38C82 52 70 40 48 39C30 38 14 38 0 38z",
  ondas: "M0 0H1440V40C1380 40 1360 70 1300 70S1220 40 1160 40 1080 72 1020 72 940 40 880 40 800 68 740 68 660 40 600 40 520 72 460 72 380 40 320 40 240 68 180 68 100 40 40 40 0 52 0 52Z",
};

/** Chorreado de chocolate como el del logo de Chococeres. */
export function ChocolateDrip({ className, variant = "organico" }: { className?: string; variant?: DripStyle }) {
  return (
    <svg
      viewBox="0 0 1440 140"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn("block w-full fill-chocolate", className)}
    >
      <path d={PATHS[variant] ?? PATHS.organico} />
    </svg>
  );
}
