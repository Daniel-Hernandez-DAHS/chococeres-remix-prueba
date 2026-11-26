import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";

import { cn } from "@/lib/utils";

import { ProductImage } from "./ProductImage";

type Props = { images: string[]; alt: string };

/** Carrusel deslizable de fotos del producto; con una sola foto se ve como imagen fija. */
export function ProductGallery({ images, alt }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  if (images.length <= 1) {
    return <ProductImage src={images[0] ?? null} alt={alt} className="transition-transform duration-500 group-hover:scale-105" />;
  }

  const go = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const next = (i + images.length) % images.length;
    el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
  };

  return (
    <>
      <div
        ref={ref}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex h-full w-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {images.map((src, i) => (
          <div key={src} className="h-full w-full shrink-0 snap-center">
            <ProductImage src={src} alt={`${alt} — foto ${i + 1} de ${images.length}`} />
          </div>
        ))}
      </div>
      <button type="button" aria-label="Foto anterior" onClick={() => go(index - 1)} className="absolute left-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-card/85 text-chocolate shadow-card">
        <ChevronLeft className="size-4" />
      </button>
      <button type="button" aria-label="Foto siguiente" onClick={() => go(index + 1)} className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-card/85 text-chocolate shadow-card">
        <ChevronRight className="size-4" />
      </button>
      <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
        {images.map((src, i) => (
          <button key={src} type="button" aria-label={`Ver foto ${i + 1}`} onClick={() => go(i)} className={cn("size-2 rounded-full bg-card/70 transition-all", i === index && "w-4 bg-card")} />
        ))}
      </div>
    </>
  );
}
