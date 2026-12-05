ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS drip_enabled boolean NOT NULL DEFAULT true;
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS drip_style text NOT NULL DEFAULT 'organico';
ALTER TABLE public.site_settings ADD CONSTRAINT site_settings_drip_style_check CHECK (drip_style IN ('organico','ondas'));