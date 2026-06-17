-- =============================================================================
-- AI Expense Intelligence — Supabase Schema
-- PostgreSQL schema with foreign keys, indexes, triggers and Row Level Security.
-- Run this in the Supabase SQL editor for a fresh project.
-- =============================================================================

-- Extensions ------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- =============================================================================
-- ENUMS
-- =============================================================================
do $$ begin
  create type payment_method as enum (
    'cash', 'card', 'upi', 'netbanking', 'wallet', 'other'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type source_type as enum (
    'manual', 'receipt', 'invoice', 'bill', 'upi_screenshot', 'other'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type transaction_type as enum ('expense', 'income');
exception when duplicate_object then null; end $$;

-- =============================================================================
-- PROFILES (mirrors auth.users)
-- =============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  currency text not null default 'INR',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =============================================================================
-- CATEGORIES
-- =============================================================================
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  icon text not null default 'Category',
  color text not null default '#64748b',
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

create index if not exists categories_user_id_idx on public.categories (user_id);

-- =============================================================================
-- TRANSACTIONS
-- =============================================================================
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category_id uuid references public.categories (id) on delete set null,
  amount numeric(14, 2) not null check (amount >= 0),
  type transaction_type not null default 'expense',
  merchant_name text,
  txn_date date not null default current_date,
  notes text,
  payment_method payment_method not null default 'other',
  source_type source_type not null default 'manual',
  invoice_number text,
  receipt_upload_id uuid,
  ai_suggested_category text,
  ai_confidence numeric(4, 3),
  needs_review boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists transactions_user_id_idx on public.transactions (user_id);
create index if not exists transactions_user_date_idx on public.transactions (user_id, txn_date desc);
create index if not exists transactions_category_idx on public.transactions (category_id);
create index if not exists transactions_merchant_idx on public.transactions (user_id, merchant_name);

-- =============================================================================
-- RECEIPT UPLOADS
-- =============================================================================
create table if not exists public.receipt_uploads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  transaction_id uuid references public.transactions (id) on delete set null,
  storage_path text,
  file_name text,
  mime_type text,
  source_type source_type not null default 'receipt',
  extracted_data jsonb,
  status text not null default 'processed',
  created_at timestamptz not null default now()
);

create index if not exists receipt_uploads_user_id_idx on public.receipt_uploads (user_id);

alter table public.transactions
  drop constraint if exists transactions_receipt_upload_fk;
alter table public.transactions
  add constraint transactions_receipt_upload_fk
  foreign key (receipt_upload_id) references public.receipt_uploads (id) on delete set null;

-- =============================================================================
-- AI INSIGHTS
-- =============================================================================
create table if not exists public.ai_insights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  period text not null default 'month',
  title text not null,
  body text not null,
  severity text not null default 'info',
  metric jsonb,
  created_at timestamptz not null default now()
);

create index if not exists ai_insights_user_id_idx on public.ai_insights (user_id, created_at desc);

-- =============================================================================
-- CONVERSATIONS (ChatGPT-style threads for the AI assistant)
-- =============================================================================
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'New chat',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists conversations_user_id_idx
  on public.conversations (user_id, updated_at desc);

-- =============================================================================
-- CHAT HISTORY
-- =============================================================================
create table if not exists public.chat_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  conversation_id uuid references public.conversations (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  context jsonb,
  created_at timestamptz not null default now()
);

-- For existing databases: add the column if the table predates conversations.
alter table public.chat_history
  add column if not exists conversation_id uuid
  references public.conversations (id) on delete cascade;

create index if not exists chat_history_user_id_idx on public.chat_history (user_id, created_at);
create index if not exists chat_history_conversation_idx
  on public.chat_history (conversation_id, created_at);

-- =============================================================================
-- TRIGGERS: updated_at maintenance
-- =============================================================================
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists categories_set_updated_at on public.categories;
create trigger categories_set_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

drop trigger if exists transactions_set_updated_at on public.transactions;
create trigger transactions_set_updated_at before update on public.transactions
  for each row execute function public.set_updated_at();

drop trigger if exists conversations_set_updated_at on public.conversations;
create trigger conversations_set_updated_at before update on public.conversations
  for each row execute function public.set_updated_at();

-- =============================================================================
-- TRIGGER: auto-create profile + default categories on signup
-- =============================================================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;

  insert into public.categories (user_id, name, icon, color, is_default)
  values
    (new.id, 'Food', 'Restaurant', '#ef4444', true),
    (new.id, 'Travel', 'DirectionsCar', '#3b82f6', true),
    (new.id, 'Shopping', 'ShoppingBag', '#8b5cf6', true),
    (new.id, 'Bills', 'ReceiptLong', '#f59e0b', true),
    (new.id, 'Health', 'MedicalServices', '#10b981', true),
    (new.id, 'Education', 'School', '#0ea5e9', true),
    (new.id, 'Entertainment', 'Movie', '#ec4899', true),
    (new.id, 'Investment', 'Savings', '#22c55e', true),
    (new.id, 'Salary', 'AccountBalanceWallet', '#14b8a6', true),
    (new.id, 'Subscriptions', 'Subscriptions', '#6366f1', true),
    (new.id, 'Fuel', 'LocalGasStation', '#f97316', true),
    (new.id, 'Groceries', 'LocalGroceryStore', '#84cc16', true),
    (new.id, 'Others', 'Category', '#64748b', true)
  on conflict (user_id, name) do nothing;

  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================================
-- ROW LEVEL SECURITY
-- =============================================================================
alter table public.profiles        enable row level security;
alter table public.categories      enable row level security;
alter table public.transactions    enable row level security;
alter table public.receipt_uploads enable row level security;
alter table public.ai_insights     enable row level security;
alter table public.conversations   enable row level security;
alter table public.chat_history    enable row level security;

-- Profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

-- Generic owner policy template applied per table
drop policy if exists "categories_all_own" on public.categories;
create policy "categories_all_own" on public.categories
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "transactions_all_own" on public.transactions;
create policy "transactions_all_own" on public.transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "receipt_uploads_all_own" on public.receipt_uploads;
create policy "receipt_uploads_all_own" on public.receipt_uploads
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "ai_insights_all_own" on public.ai_insights;
create policy "ai_insights_all_own" on public.ai_insights
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "conversations_all_own" on public.conversations;
create policy "conversations_all_own" on public.conversations
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "chat_history_all_own" on public.chat_history;
create policy "chat_history_all_own" on public.chat_history
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- =============================================================================
-- STORAGE BUCKET for receipts (private)
-- =============================================================================
insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', false)
on conflict (id) do nothing;

drop policy if exists "receipts_owner_all" on storage.objects;
create policy "receipts_owner_all" on storage.objects
  for all
  using (bucket_id = 'receipts' and auth.uid()::text = (storage.foldername(name))[1])
  with check (bucket_id = 'receipts' and auth.uid()::text = (storage.foldername(name))[1]);
