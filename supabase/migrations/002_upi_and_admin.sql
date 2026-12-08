-- ============================================================
-- HPL CLOTHING — UPI Checkout, Screenshot Storage & Admin RLS
-- Run this in Supabase Dashboard -> SQL Editor
-- ============================================================

create extension if not exists "pgcrypto";

-- Ensure orders table exists (in case 001 wasn't run yet)
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  buyer_name text not null,
  hostel_block text,
  room_no text,
  phone text not null,
  email text,
  status text default 'pending_verification',
  razorpay_order_id text,
  razorpay_payment_id text,
  total_amount int not null,
  created_at timestamptz default now()
);

-- Add UPI / Student / Jersey columns
alter table orders add column if not exists reg_no text;
alter table orders add column if not exists product_name text;
alter table orders add column if not exists team_name text;
alter table orders add column if not exists jersey_style text;
alter table orders add column if not exists size text;
alter table orders add column if not exists qty int default 1;
alter table orders add column if not exists utr_number text;
alter table orders add column if not exists screenshot_url text;
alter table orders add column if not exists coupon_code text;
alter table orders add column if not exists base_subtotal int;
alter table orders add column if not exists gst_amount int;
alter table orders add column if not exists player_name text;
alter table orders add column if not exists player_number text;

create index if not exists idx_orders_order_number on orders(order_number);
create index if not exists idx_orders_created_at on orders(created_at desc);

-- ============================================================
-- ROW LEVEL SECURITY (Orders)
-- ============================================================
alter table orders enable row level security;

-- Drop old policies if re-running
drop policy if exists "Anon can insert orders" on orders;
drop policy if exists "Authenticated admin can read orders" on orders;
drop policy if exists "Authenticated admin can update orders" on orders;
drop policy if exists "Authenticated admin can delete orders" on orders;

-- 1. Anyone (checkout customers) can INSERT a valid new order
create policy "Anon can insert orders"
  on orders
  for insert
  to anon, authenticated
  with check (
    length(trim(order_number)) >= 4
    and length(trim(buyer_name)) >= 2
    and length(trim(coalesce(reg_no, ''))) >= 4
    and length(trim(phone)) >= 10
    and length(trim(coalesce(utr_number, ''))) >= 6
    and total_amount > 0
  );

-- 2. ONLY the hpl_admin account can READ all orders
create policy "Authenticated admin can read orders"
  on orders
  for select
  to authenticated
  using ((auth.jwt() -> 'user_metadata' ->> 'role') = 'hpl_admin');

-- 3. ONLY the hpl_admin account can UPDATE order status
create policy "Authenticated admin can update orders"
  on orders
  for update
  to authenticated
  using ((auth.jwt() -> 'user_metadata' ->> 'role') = 'hpl_admin')
  with check ((auth.jwt() -> 'user_metadata' ->> 'role') = 'hpl_admin');

-- 4. ONLY the hpl_admin account can DELETE orders
create policy "Authenticated admin can delete orders"
  on orders
  for delete
  to authenticated
  using ((auth.jwt() -> 'user_metadata' ->> 'role') = 'hpl_admin');

-- ============================================================
-- SECURE ORDER TRACKING RPC (Requires BOTH Order ID + Student Email)
-- ============================================================
drop function if exists track_order(text, text);

create or replace function track_order(p_order_number text, p_email text)
returns table (
  order_number text,
  status text,
  product_name text,
  team_name text,
  jersey_style text,
  size text,
  qty int,
  player_name text,
  player_number text,
  total_amount int,
  coupon_code text,
  hostel_block text,
  created_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select
    o.order_number,
    o.status,
    o.product_name,
    o.team_name,
    o.jersey_style,
    o.size,
    o.qty,
    o.player_name,
    o.player_number,
    o.total_amount,
    o.coupon_code,
    o.hostel_block,
    o.created_at
  from orders o
  where upper(trim(o.order_number)) = upper(trim(p_order_number))
    and lower(trim(coalesce(o.email, ''))) = lower(trim(p_email))
    and length(trim(p_order_number)) >= 4
    and length(trim(p_email)) >= 5
  limit 1;
$$;

revoke all on function track_order(text, text) from public;
grant execute on function track_order(text, text) to anon, authenticated;

-- ============================================================
-- STORAGE BUCKET FOR PAYMENT SCREENSHOTS
-- ============================================================
insert into storage.buckets (id, name, public)
values ('payment-screenshots', 'payment-screenshots', true)
on conflict (id) do nothing;

drop policy if exists "Anyone can upload payment screenshots" on storage.objects;
drop policy if exists "Public read payment screenshots" on storage.objects;

create policy "Anyone can upload payment screenshots"
  on storage.objects
  for insert
  to anon, authenticated
  with check (bucket_id = 'payment-screenshots');

create policy "Public read payment screenshots"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'payment-screenshots');

-- ============================================================
-- DYNAMIC DISCOUNT COUPONS TABLE
-- ============================================================
create table if not exists coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  discount_type text not null check (discount_type in ('fixed_price', 'flat_off', 'percent_off')),
  discount_value numeric not null check (discount_value > 0),
  description text,
  is_active boolean default true,
  created_at timestamptz default now()
);

insert into coupons (code, discount_type, discount_value, description, is_active)
values ('HPL60', 'fixed_price', 299, 'Flat ₹299 per jersey incl. 5% GST', true)
on conflict (code) do nothing;

alter table coupons enable row level security;

drop policy if exists "Anyone can read coupons" on coupons;
drop policy if exists "Admin can insert coupons" on coupons;
drop policy if exists "Admin can update coupons" on coupons;
drop policy if exists "Admin can delete coupons" on coupons;

create policy "Anyone can read coupons"
  on coupons
  for select
  to anon, authenticated
  using (true);

create policy "Admin can insert coupons"
  on coupons
  for insert
  to authenticated
  with check ((auth.jwt() -> 'user_metadata' ->> 'role') = 'hpl_admin');

create policy "Admin can update coupons"
  on coupons
  for update
  to authenticated
  using ((auth.jwt() -> 'user_metadata' ->> 'role') = 'hpl_admin')
  with check ((auth.jwt() -> 'user_metadata' ->> 'role') = 'hpl_admin');

create policy "Admin can delete coupons"
  on coupons
  for delete
  to authenticated
  using ((auth.jwt() -> 'user_metadata' ->> 'role') = 'hpl_admin');

-- ============================================================
-- LIVE SIZE STOCK CONTROL TABLE
-- ============================================================
create table if not exists jersey_stock (
  id uuid primary key default gen_random_uuid(),
  product_slug text not null,
  size text not null,
  stock_qty int not null default 25 check (stock_qty >= 0),
  is_disabled boolean not null default false,
  updated_at timestamptz default now(),
  unique (product_slug, size)
);

alter table jersey_stock enable row level security;

drop policy if exists "Anyone can read jersey stock" on jersey_stock;
drop policy if exists "Admin can insert jersey stock" on jersey_stock;
drop policy if exists "Admin can update jersey stock" on jersey_stock;
drop policy if exists "Admin can delete jersey stock" on jersey_stock;

create policy "Anyone can read jersey stock"
  on jersey_stock
  for select
  to anon, authenticated
  using (true);

create policy "Admin can insert jersey stock"
  on jersey_stock
  for insert
  to authenticated
  with check ((auth.jwt() -> 'user_metadata' ->> 'role') = 'hpl_admin');

create policy "Admin can update jersey stock"
  on jersey_stock
  for update
  to authenticated
  using ((auth.jwt() -> 'user_metadata' ->> 'role') = 'hpl_admin')
  with check ((auth.jwt() -> 'user_metadata' ->> 'role') = 'hpl_admin');

create policy "Admin can delete jersey stock"
  on jersey_stock
  for delete
  to authenticated
  using ((auth.jwt() -> 'user_metadata' ->> 'role') = 'hpl_admin');

create or replace function decrement_jersey_stock(p_product_slug text, p_size text, p_qty int default 1)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update jersey_stock
  set stock_qty = greatest(0, stock_qty - greatest(1, p_qty)),
      updated_at = now()
  where product_slug = p_product_slug
    and size = p_size;
end;
$$;

revoke all on function decrement_jersey_stock(text, text, int) from public;
grant execute on function decrement_jersey_stock(text, text, int) to anon, authenticated;
