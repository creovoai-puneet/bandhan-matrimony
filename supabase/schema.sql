-- Bandhan Matrimony — Free-Tier Supabase PostgreSQL Schema
-- Developer: Puneet Takkar | Support: Ghaintyaar5@gmail.com
-- Run this once inside: Supabase Dashboard -> SQL Editor -> New Query

create extension if not exists "pgcrypto";

-- 1) User profiles (18+ only)
create table if not exists public.profiles (
  id uuid primary key default auth.uid(),
  name text not null,
  age integer not null check (age >= 18 and age <= 80),
  gender text not null check (gender in ('male', 'female')),
  height_label text,
  city text,
  state text,
  religion text,
  community text,
  mother_tongue text,
  marital_status text default 'Never Married',
  education text,
  profession text,
  income text,
  about text,
  photo_url text,
  verified boolean default false,
  plan text default 'free' check (plan in ('free', 'gold', 'platinum')),
  family jsonb default '{}'::jsonb,
  lifestyle jsonb default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2) Interests / Connect requests & mutual matches
create table if not exists public.interests (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references public.profiles(id) on delete cascade,
  to_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  note text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (from_id, to_id)
);

-- 3) Chat messages
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  read boolean default false,
  created_at timestamptz default now()
);

-- 4) UGC Safety Reports (Google Play CSAE & UGC compliance)
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null,
  details text,
  created_at timestamptz default now()
);

-- 5) Blocked users
create table if not exists public.blocked_users (
  user_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, blocked_id)
);

-- 6) Verified Razorpay / UPI payment log (written by server service role)
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id text,
  plan_id text not null,
  amount_inr integer not null,
  razorpay_order_id text,
  razorpay_payment_id text,
  status text not null check (status in ('initiated', 'completed', 'failed')),
  created_at timestamptz default now()
);

-- Enable Row Level Security (RLS) on every table
alter table public.profiles enable row level security;
alter table public.interests enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;
alter table public.blocked_users enable row level security;
alter table public.payments enable row level security;

-- RLS Policies
create policy "Profiles readable by authenticated users"
  on public.profiles for select to authenticated using (true);

create policy "Users manage own profile"
  on public.profiles for all to authenticated using (auth.uid() = id) with check (auth.uid() = id);

create policy "Users view own interests"
  on public.interests for select to authenticated using (auth.uid() = from_id or auth.uid() = to_id);

create policy "Users send own interests"
  on public.interests for insert to authenticated with check (auth.uid() = from_id);

create policy "Recipients respond to interests"
  on public.interests for update to authenticated using (auth.uid() = to_id);

create policy "Users read own messages"
  on public.messages for select to authenticated using (auth.uid() = sender_id or auth.uid() = recipient_id);

create policy "Users send own messages"
  on public.messages for insert to authenticated with check (auth.uid() = sender_id);

create policy "Users create reports"
  on public.reports for insert to authenticated with check (auth.uid() = reporter_id);

create policy "Users manage own block list"
  on public.blocked_users for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
