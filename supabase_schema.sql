-- Run this in Supabase Dashboard → SQL Editor

-- Messages (raw message store, persisted from client after each API fetch)
create table if not exists messages (
  id text primary key,
  conversation_id text not null,
  platform text not null,
  from_id text,
  from_name text,
  message text,
  created_time text,
  attachments text,
  synced_at timestamptz not null default now()
);

-- LLM settings (single row, id always = 1)
create table if not exists llm_settings (
  id int primary key default 1,
  provider text default '',
  api_key text default '',
  model_id text default '',
  updated_at timestamptz not null default now()
);

-- Seed default LLM settings row
insert into llm_settings (id) values (1)
on conflict do nothing;

-- Enable RLS on new tables
alter table messages enable row level security;
alter table llm_settings enable row level security;

drop policy if exists "allow all" on messages;
drop policy if exists "allow all" on llm_settings;

create policy "allow all" on messages for all using (true) with check (true);
create policy "allow all" on llm_settings for all using (true) with check (true);

-- Conversation metadata (category / status / priority per conversation)
create table if not exists conversation_meta (
  id text primary key,
  platform text not null,
  category text,
  status text not null default 'Open',
  priority text not null default 'Medium',
  updated_at timestamptz not null default now()
);

-- Categories
create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  priority text not null default 'Medium',
  created_at timestamptz not null default now()
);

-- Assignees
create table if not exists assignees (
  id uuid primary key default gen_random_uuid(),
  role text not null,
  email text not null,
  created_at timestamptz not null default now()
);

-- Response templates
create table if not exists templates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

-- Automations
create table if not exists automations (
  id uuid primary key default gen_random_uuid(),
  parts jsonb not null,
  action text not null,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

-- Brand settings (single row, id always = 1)
create table if not exists brand_settings (
  id int primary key default 1,
  name text default '',
  tone text default 'Friendly & Casual',
  sign_off text default 'Warm regards, Support Team',
  support_email text default '',
  whatsapp text default '',
  updated_at timestamptz not null default now()
);

-- Team members
create table if not exists team_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null default 'Agent',
  email text not null,
  created_at timestamptz not null default now()
);

-- Seed default categories
insert into categories (name, priority) values
  ('Product Complaint', 'High'),
  ('Refund / Return Request', 'High'),
  ('Order Status Query', 'Medium'),
  ('Influencer / Creator Collab', 'Medium'),
  ('Sponsorship Request', 'Low'),
  ('Business / Brand Collab', 'Low'),
  ('Service Introduction', 'Low'),
  ('General Appreciation', 'Low'),
  ('Media / PR Enquiry', 'Medium'),
  ('Other', 'Medium')
on conflict do nothing;

-- Seed default assignees
insert into assignees (role, email) values
  ('Operations', 'ops@yourbrand.com'),
  ('Marketing', 'marketing@yourbrand.com'),
  ('Founder', 'founder@yourbrand.com'),
  ('Social Media Manager', 'social@yourbrand.com')
on conflict do nothing;

-- Seed default templates
insert into templates (title, body) values
  ('Ask for Order Number', 'Thank you for reaching out! Could you please share your order number so we can look into this right away?'),
  ('Refund Acknowledgement', 'We have received your refund request and our team is reviewing it. You will hear from us within 24–48 hours.'),
  ('Replacement Confirmed', 'We are sorry for the inconvenience. A replacement has been arranged and will be dispatched within 24 hours.'),
  ('Influencer Collab Interest', 'Thank you for reaching out! We love your content. Our marketing team will review your profile and get back to you within 3–5 business days.'),
  ('General Appreciation Reply', 'Thank you for your kind words. It means a lot to our team. We hope to keep delighting you!')
on conflict do nothing;

-- Seed default brand settings row
insert into brand_settings (id) values (1)
on conflict do nothing;

-- Seed default team members
insert into team_members (name, role, email) values
  ('Founder', 'Admin', 'founder@yourbrand.com'),
  ('Social Media Manager', 'Agent', 'social@yourbrand.com'),
  ('Operations Lead', 'Agent', 'ops@yourbrand.com')
on conflict do nothing;

-- Enable Row Level Security (allow all for anon key — tighten later)
alter table conversation_meta enable row level security;
alter table categories enable row level security;
alter table assignees enable row level security;
alter table templates enable row level security;
alter table automations enable row level security;
alter table brand_settings enable row level security;
alter table team_members enable row level security;

create policy "allow all" on conversation_meta for all using (true) with check (true);
create policy "allow all" on categories for all using (true) with check (true);
create policy "allow all" on assignees for all using (true) with check (true);
create policy "allow all" on templates for all using (true) with check (true);
create policy "allow all" on automations for all using (true) with check (true);
create policy "allow all" on brand_settings for all using (true) with check (true);
create policy "allow all" on team_members for all using (true) with check (true);

-- ── Migration: add triage columns to conversation_meta ────────────
alter table conversation_meta
  add column if not exists last_customer_message_at timestamptz,
  add column if not exists trigger_message text,
  add column if not exists participant_name text,
  add column if not exists last_message_snippet text,
  add column if not exists show_on_dashboard boolean not null default false,
  add column if not exists classified_at timestamptz,
  add column if not exists sender_id text;

create index if not exists idx_conv_meta_sender_id on conversation_meta(sender_id);

-- Enable realtime for conversation_meta (needed for Dashboard live updates)
alter publication supabase_realtime add table conversation_meta;
