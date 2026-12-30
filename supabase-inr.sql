-- Apply to the existing Supabase tables when using hosted storage.
-- Existing purchases and financial goals were entered in pounds.
ALTER TABLE public.product_history
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'GBP',
  ADD COLUMN IF NOT EXISTS product jsonb,
  ADD COLUMN IF NOT EXISTS category text,
  ADD COLUMN IF NOT EXISTS amount numeric,
  ALTER COLUMN barcode DROP NOT NULL;

ALTER TABLE public.user_goals
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'GBP';

ALTER TABLE public.savings_challenges
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'GBP';
