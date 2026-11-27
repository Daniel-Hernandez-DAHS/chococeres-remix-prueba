CREATE TABLE public.site_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  whatsapp_number text NOT NULL DEFAULT '573003598288',
  whatsapp_display text NOT NULL DEFAULT '+57 300 359 8288',
  highlight_1 text NOT NULL DEFAULT 'Frases personalizadas',
  highlight_2 text NOT NULL DEFAULT 'Chocolates rellenos',
  location text NOT NULL DEFAULT 'El Santuario - Antioquia',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.site_settings TO anon, authenticated;
GRANT UPDATE ON public.site_settings TO authenticated;
GRANT ALL ON public.site_settings TO service_role;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone reads settings" ON public.site_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "staff updates settings" ON public.site_settings FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'super_admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'super_admin'));
INSERT INTO public.site_settings (id) VALUES (1);

CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source text NOT NULL DEFAULT 'web' CHECK (source IN ('web','manual')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','delivered')),
  customer_name text NOT NULL DEFAULT '',
  phone text NOT NULL,
  address text NOT NULL DEFAULT '',
  references_note text NOT NULL DEFAULT '',
  delivery_date date NOT NULL,
  delivery_time text NOT NULL DEFAULT '',
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  total integer NOT NULL DEFAULT 0,
  filling text NOT NULL DEFAULT '',
  gift_note text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  title text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX orders_delivery_date_idx ON public.orders (delivery_date);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manages orders" ON public.orders FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'super_admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'super_admin'));