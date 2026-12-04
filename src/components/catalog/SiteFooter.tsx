import { Download, Instagram, MapPin, MessageCircle } from "lucide-react";

import { brand } from "@/data/brand";

import { instagramUrl, useSiteSettings } from "@/lib/settings";
import { useInstallPrompt } from "./InstallPrompt";

import { StarIcon } from "./Stars";

export function SiteFooter() {
  const settings = useSiteSettings();
  const { installed, requestInstall } = useInstallPrompt();
  return (
    <footer className="relative overflow-hidden bg-chocolate text-chocolate-foreground">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-5 py-12 text-center">
        <div className="flex items-center gap-2 text-caramel">
          <StarIcon className="size-3" />
          <StarIcon className="size-4" />
          <StarIcon className="size-3" />
        </div>
        <p className="font-display text-2xl font-semibold">{brand.name}</p>
        <p className="max-w-sm text-sm opacity-80">{brand.tagline}</p>
        <div className="flex flex-wrap justify-center gap-3 text-sm">
          <a
            href={instagramUrl(settings.instagram_handle)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-display text-base font-semibold text-primary-foreground shadow-lg transition-transform hover:scale-105"
          >
            <Instagram className="size-5" /> @{settings.instagram_handle.replace(/^@/, "")}
          </a>
          <a
            href={`https://wa.me/${settings.whatsapp_number}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Escríbenos por WhatsApp al ${settings.whatsapp_display}`}
            className="inline-flex items-center gap-2 rounded-full bg-whatsapp px-5 py-2.5 font-display text-base font-semibold text-whatsapp-foreground shadow-lg transition-transform hover:scale-105"
          >
            <MessageCircle className="size-5" /> WhatsApp
          </a>
          {!installed && (
            <button
              type="button"
              onClick={() => void requestInstall()}
              className="inline-flex items-center gap-2 rounded-full bg-caramel px-5 py-2.5 font-display text-base font-semibold text-caramel-foreground shadow-lg transition-transform hover:scale-105"
            >
              <Download className="size-5" /> ¡Antójate aquí!
            </button>
          )}
        </div>
        <p className="inline-flex items-center gap-1 text-xs opacity-70">
          <MapPin className="size-3.5" /> {settings.location}
        </p>
      </div>
    </footer>
  );
}
