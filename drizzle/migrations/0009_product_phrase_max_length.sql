ALTER TABLE public.products
  ADD COLUMN phrase_max_length integer NOT NULL DEFAULT 30,
  ADD CONSTRAINT products_phrase_max_length_check CHECK (phrase_max_length BETWEEN 1 AND 30);