-- =====================================================================
-- deneyenesor - Sade Forum Supabase Kurulumu
-- =====================================================================

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 4 and 140),
  author text not null default 'Misafir' check (char_length(author) between 1 and 50),
  category text not null default 'Genel',
  body text not null check (char_length(body) between 8 and 4000),
  is_hidden boolean not null default false,
  report_count int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.replies (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  author text not null default 'Misafir' check (char_length(author) between 1 and 50),
  body text not null check (char_length(body) between 3 and 2500),
  is_hidden boolean not null default false,
  report_count int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_topics_created on public.topics (created_at desc);
create index if not exists idx_replies_topic on public.replies (topic_id, created_at asc);

alter table public.topics enable row level security;
alter table public.replies enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert on public.topics to anon, authenticated;
grant select, insert on public.replies to anon, authenticated;

drop policy if exists "topics_read" on public.topics;
create policy "topics_read" on public.topics
  for select to anon, authenticated using (is_hidden = false);

drop policy if exists "topics_insert" on public.topics;
create policy "topics_insert" on public.topics
  for insert to anon, authenticated with check (true);

drop policy if exists "replies_read" on public.replies;
create policy "replies_read" on public.replies
  for select to anon, authenticated using (is_hidden = false);

drop policy if exists "replies_insert" on public.replies;
create policy "replies_insert" on public.replies
  for insert to anon, authenticated with check (true);

create or replace function public.report_topic(target_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  update public.topics
  set report_count = report_count + 1
  where id = target_id;
end;
$$;

create or replace function public.report_reply(target_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  update public.replies
  set report_count = report_count + 1
  where id = target_id;
end;
$$;

grant execute on function public.report_topic(uuid) to anon, authenticated;
grant execute on function public.report_reply(uuid) to anon, authenticated;

insert into public.topics (title, author, category, body)
values (
  'deneyenesor forumuna hoş geldiniz',
  'Moderatör',
  'Genel',
  'Bu sade yeşil-beyaz forum alanında sorularını sorabilir, deneyimini paylaşabilir veya başlıklara yanıt verebilirsin.'
)
on conflict do nothing;
