-- TicketPilot schema for Supabase/PostgreSQL

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  customer_name text not null,
  description text not null,
  category text not null default 'General'
    check (category in ('Technical', 'Billing', 'Account', 'Feature Request', 'General')),
  priority text not null default 'Medium'
    check (priority in ('Low', 'Medium', 'High', 'Urgent')),
  status text not null default 'Open'
    check (status in ('Open', 'In Progress', 'Resolved')),
  created_at timestamptz not null default now()
);

alter table public.tickets enable row level security;

drop policy if exists "Public demo access to tickets" on public.tickets;

-- MVP demo policy: grants the public anon/authenticated roles SELECT, INSERT, UPDATE, and DELETE.
create policy "Public demo access to tickets"
  on public.tickets
  for all
  to anon, authenticated
  using (true)
  with check (true);
