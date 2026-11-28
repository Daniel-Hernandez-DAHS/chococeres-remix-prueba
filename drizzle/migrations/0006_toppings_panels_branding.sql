CREATE TABLE public.toppings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  price integer NOT NULL DEFAULT 0 CHECK (price >= 0),
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.toppings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.toppings TO authenticated;
GRANT ALL ON public.toppings TO service_role;
ALTER TABLE public.toppings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone reads active toppings" ON public.toppings FOR SELECT TO anon, authenticated
  USING (active OR public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'super_admin'));
CREATE POLICY "staff manages toppings" ON public.toppings FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'super_admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'super_admin'));
INSERT INTO public.toppings (name, price, sort_order) VALUES ('Maní',0,1),('Oreo',0,2),('Quipitos',0,3),('Caramelo salado',0,4);

CREATE TABLE public.catalogs (
  slug text PRIMARY KEY CHECK (slug ~ '^[a-z0-9-]{2,40}$'),
  menu_label text NOT NULL,
  badge text NOT NULL DEFAULT '',
  heading text NOT NULL DEFAULT '',
  section_title text NOT NULL DEFAULT 'Nuestros detalles',
  order_title text NOT NULL DEFAULT 'Pedido Chococeres',
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.catalogs TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.catalogs TO authenticated;
GRANT ALL ON public.catalogs TO service_role;
ALTER TABLE public.catalogs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone reads active catalogs" ON public.catalogs FOR SELECT TO anon, authenticated
  USING (active OR public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'super_admin'));
CREATE POLICY "staff manages catalogs" ON public.catalogs FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'super_admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'super_admin'));
INSERT INTO public.catalogs (slug, menu_label, badge, heading, section_title, order_title, sort_order) VALUES
 ('general','Detalles para toda ocasión','Detalles para toda ocasión','Detalles con sabor a chocolate para cualquier momento','Nuestros detalles','Pedido Chococeres',1),
 ('navidad','Navidad','Catálogo de Navidad 2026','Esta Navidad, regala momentos con sabor a chocolate','Dulces para esta Navidad','Pedido Navideño Chococeres',2),
 ('cumpleanos','Cumpleaños','Catálogo de cumpleaños','Celebra su cumpleaños con un detalle de chocolate','Sorpresas de cumpleaños','Pedido de Cumpleaños Chococeres',3),
 ('madres','Día de la Madre','Catálogo Día de la Madre','Para mamá, el detalle más dulce','Regalos para mamá','Pedido Día de la Madre Chococeres',4);

ALTER TABLE public.products ADD COLUMN topping_ids text[] NOT NULL DEFAULT '{}'::text[];

ALTER TABLE public.site_settings
  ADD COLUMN logo_url text,
  ADD COLUMN slogan text NOT NULL DEFAULT 'Hacemos realidad tus ideas con sabor a chocolate',
  ADD COLUMN hero_badge text NOT NULL DEFAULT 'Detalles para toda ocasión',
  ADD COLUMN hero_title text NOT NULL DEFAULT 'Detalles con sabor a chocolate para cualquier momento';