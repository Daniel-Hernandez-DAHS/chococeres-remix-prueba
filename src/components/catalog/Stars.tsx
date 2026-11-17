import type React from "react";
import { cn } from "@/lib/utils";

export function StarIcon({
  className,
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" style={style} className={cn("fill-current", className)}>
      <path d="M12 2.5l2.6 6.2 6.7.6-5.1 4.4 1.6 6.6L12 16.8l-5.8 3.5 1.6-6.6-5.1-4.4 6.7-.6z" />
    </svg>
  );
}

const STARS = [
  { top: "8%", left: "6%", size: "size-3", delay: "0s" },
  { top: "18%", left: "44%", size: "size-2", delay: "1.2s" },
  { top: "12%", left: "82%", size: "size-4", delay: "0.6s" },
  { top: "62%", left: "4%", size: "size-2", delay: "2s" },
  { top: "78%", left: "38%", size: "size-3", delay: "0.3s" },
  { top: "70%", left: "90%", size: "size-2", delay: "1.6s" },
  { top: "40%", left: "24%", size: "size-2", delay: "2.4s" },
];

export function StarField({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0", className)}>
      {STARS.map((s, i) => (
        <StarIcon
          key={i}
          className={cn("absolute animate-twinkle text-caramel", s.size)}
          style={{ top: s.top, left: s.left, animationDelay: s.delay }}
        />
      ))}
    </div>
  );
}
