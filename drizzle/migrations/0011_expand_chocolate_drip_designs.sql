ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS drip_custom_url text;

ALTER TABLE public.site_settings DROP CONSTRAINT site_settings_drip_style_check;
ALTER TABLE public.site_settings ADD CONSTRAINT site_settings_drip_style_check CHECK (drip_style IN ('organico', 'definidas', 'ondas', 'sutiles', 'personalizado'));
ALTER TABLE public.site_settings ADD CONSTRAINT site_settings_custom_drip_check CHECK (drip_style <> 'personalizado' OR drip_custom_url IS NOT NULL);