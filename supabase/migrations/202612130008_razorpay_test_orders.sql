alter table public.payments
  add column razorpay_order_id text unique,
  add column updated_at timestamptz not null default now();
