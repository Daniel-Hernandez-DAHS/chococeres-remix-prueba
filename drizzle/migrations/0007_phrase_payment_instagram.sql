ALTER TABLE public.products ADD COLUMN IF NOT EXISTS phrase_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS instagram_handle text NOT NULL DEFAULT 'chococeres';
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS payment_message text NOT NULL DEFAULT 'Para hacer la reserva de tu pedido debes pagar el 50% del total y enviarnos el comprobante por WhatsApp.';
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS bank_accounts text NOT NULL DEFAULT '';
COMMENT ON COLUMN public.orders.filling IS 'DEPRECATED: toppings are stored per item';
COMMENT ON COLUMN public.orders.delivery_time IS 'DEPRECATED: orders only keep the delivery date';