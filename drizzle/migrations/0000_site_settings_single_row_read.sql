DROP POLICY IF EXISTS "anyone reads settings" ON public.site_settings;
CREATE POLICY "anyone reads store settings row" ON public.site_settings FOR SELECT TO anon, authenticated USING (id = 1);