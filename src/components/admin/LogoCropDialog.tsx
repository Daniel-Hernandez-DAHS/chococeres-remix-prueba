import { type PointerEvent, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";

const VIEW = 280;
const OUT = 512;

type View = { zoom: number; x: number; y: number };

function clampView(img: HTMLImageElement, v: View): View {
  const base = Math.max(VIEW / img.width, VIEW / img.height);
  const w = img.width * base * v.zoom;
  const h = img.height * base * v.zoom;
  const mx = (w - VIEW) / 2;
  const my = (h - VIEW) / 2;
  return { zoom: v.zoom, x: Math.min(mx, Math.max(-mx, v.x)), y: Math.min(my, Math.max(-my, v.y)) };
}

function draw(ctx: CanvasRenderingContext2D, img: HTMLImageElement, v: View, size: number) {
  const k = size / VIEW;
  const base = Math.max(VIEW / img.width, VIEW / img.height) * v.zoom * k;
  const w = img.width * base;
  const h = img.height * base;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(img, (size - w) / 2 + v.x * k, (size - h) / 2 + v.y * k, w, h);
}

function drawBadge(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.arc(112, 112, 88, 0, Math.PI * 2);
  ctx.fillStyle = "#c81e2d";
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 120px Fredoka, Nunito, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("A", 112, 118);
}

const toBlob = (c: HTMLCanvasElement) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("crop"))), "image/png"));

export function LogoCropDialog({ file, onCancel, onDone }: {
  file: File | null;
  onCancel: () => void;
  onDone: (logo: File, adminIcon: File) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [view, setView] = useState<View>({ zoom: 1, x: 0, y: 0 });
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

  useEffect(() => {
    if (!file) { setImg(null); return; }
    const url = URL.createObjectURL(file);
    const el = new Image();
    el.onload = () => { setImg(el); setView({ zoom: 1, x: 0, y: 0 }); };
    el.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx && img) draw(ctx, img, view, VIEW);
  }, [img, view]);

  const onDown = (e: PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, x: view.x, y: view.y };
  };
  const onMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d || !img) return;
    setView(clampView(img, { zoom: view.zoom, x: d.x + e.clientX - d.px, y: d.y + e.clientY - d.py }));
  };

  const confirm = async () => {
    if (!img) return;
    const c = document.createElement("canvas");
    c.width = OUT; c.height = OUT;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    draw(ctx, img, view, OUT);
    const logo = await toBlob(c);
    drawBadge(ctx);
    const admin = await toBlob(c);
    onDone(new File([logo], "logo.png", { type: "image/png" }), new File([admin], "logo-admin.png", { type: "image/png" }));
  };

  return (
    <Dialog open={!!file} onOpenChange={(o) => { if (!o) onCancel(); }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Ajusta tu logo</DialogTitle>
          <DialogDescription>Arrastra la foto para centrarla y usa el zoom para acercarla.</DialogDescription>
        </DialogHeader>
        <div className="relative mx-auto overflow-hidden rounded-2xl border" style={{ width: VIEW, height: VIEW }}>
          <canvas
            ref={canvasRef}
            width={VIEW}
            height={VIEW}
            aria-label="Vista del recorte"
            className="cursor-grab touch-none active:cursor-grabbing"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={() => { drag.current = null; }}
            onPointerCancel={() => { drag.current = null; }}
          />
          <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
            {Array.from({ length: 9 }, (_, i) => <span key={i} className="border border-white/50" />)}
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-sm font-medium">Zoom</p>
          <Slider
            aria-label="Zoom"
            min={1}
            max={4}
            step={0.01}
            value={[view.zoom]}
            onValueChange={([z]) => { if (img && z !== undefined) setView(clampView(img, { ...view, zoom: z })); }}
          />
        </div>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onCancel}>Cancelar</Button>
          <Button type="button" onClick={confirm} disabled={!img}>Usar este recorte</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
