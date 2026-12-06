-- Damke Avto: схема базы для Supabase.
-- Посетители (anon) читают каталог и настройки и могут оставить заявку.
-- Всё остальное — только админы из таблицы public.admins.

/* ---------- Админы ---------- */
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
create policy "admins: видит себя" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

/* ---------- Авто: публичная часть ---------- */
create table public.cars (
  id text primary key,
  status text not null default 'sale' check (status in ('sale', 'reserved', 'sold')),
  price integer not null check (price > 0),
  data jsonb not null default '{}'::jsonb, -- марка, модель, год, фото, описание и т.д.
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sold_at timestamptz
);
create index cars_created_at_idx on public.cars (created_at desc);
alter table public.cars enable row level security;
create policy "cars: читают все" on public.cars
  for select to anon, authenticated using (true);
create policy "cars: админ добавляет" on public.cars
  for insert to authenticated with check ((select public.is_admin()));
create policy "cars: админ меняет" on public.cars
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "cars: админ удаляет" on public.cars
  for delete to authenticated using ((select public.is_admin()));

/* ---------- Авто: закрытая часть (цена хозяину, контакты) ---------- */
create table public.cars_private (
  car_id text primary key references public.cars (id) on delete cascade,
  owner_price integer not null check (owner_price > 0),
  owner jsonb not null default '{}'::jsonb,
  lead_id text
);
alter table public.cars_private enable row level security;
create policy "cars_private: только админ" on public.cars_private
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

/* ---------- Заявки от владельцев ---------- */
create table public.leads (
  id text primary key default replace(gen_random_uuid()::text, '-', ''),
  car_name text not null check (char_length(car_name) between 1 and 120),
  year integer check (year between 1950 and 2100),
  price integer check (price >= 0),
  mileage integer check (mileage >= 0),
  tariff text not null check (tariff in ('review', 'commission')),
  name text not null check (char_length(name) between 1 and 80),
  phone text not null check (phone ~ '^996[0-9]{9}$'),
  comment text not null default '' check (char_length(comment) <= 1000),
  status text not null default 'new' check (status in ('new', 'in_work', 'converted', 'closed')),
  car_id text references public.cars (id) on delete set null,
  -- фото от владельца: пути в закрытом бакете lead-photos, не больше 10
  photos jsonb not null default '[]'::jsonb
    check (jsonb_typeof(photos) = 'array' and jsonb_array_length(photos) <= 10),
  created_at timestamptz not null default now()
);
create index leads_created_at_idx on public.leads (created_at desc);
create index leads_car_id_idx on public.leads (car_id);
alter table public.leads enable row level security;
-- Посетитель может только отправить новую заявку — прочитать чужие нельзя.
create policy "leads: посетитель отправляет" on public.leads
  for insert to anon, authenticated with check (status = 'new' and car_id is null);
create policy "leads: админ читает" on public.leads
  for select to authenticated using ((select public.is_admin()));
create policy "leads: админ меняет" on public.leads
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "leads: админ удаляет" on public.leads
  for delete to authenticated using ((select public.is_admin()));

/* ---------- Настройки салона (одна строка) ---------- */
create table public.settings (
  id integer primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.settings enable row level security;
create policy "settings: читают все" on public.settings
  for select to anon, authenticated using (true);
create policy "settings: админ меняет" on public.settings
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
insert into public.settings (id, data) values (1, '{}'::jsonb);

/* ---------- Фото авто (Storage) ---------- */
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('car-photos', 'car-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

create policy "car-photos: админ загружает" on storage.objects
  for insert to authenticated with check (bucket_id = 'car-photos' and (select public.is_admin()));
create policy "car-photos: админ меняет" on storage.objects
  for update to authenticated using (bucket_id = 'car-photos' and (select public.is_admin()));
create policy "car-photos: админ удаляет" on storage.objects
  for delete to authenticated using (bucket_id = 'car-photos' and (select public.is_admin()));
create policy "car-photos: админ видит список" on storage.objects
  for select to authenticated using (bucket_id = 'car-photos' and (select public.is_admin()));

/* ---------- Фото из заявок (закрытые: видит только админ) ---------- */
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lead-photos', 'lead-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

-- посетитель может только загрузить новое фото (перезаписать, прочитать или удалить — нет)
create policy "lead-photos: посетитель загружает" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'lead-photos');
create policy "lead-photos: админ смотрит" on storage.objects
  for select to authenticated using (bucket_id = 'lead-photos' and (select public.is_admin()));
create policy "lead-photos: админ удаляет" on storage.objects
  for delete to authenticated using (bucket_id = 'lead-photos' and (select public.is_admin()));

/* ---------- Права для API (в новых проектах не выдаются автоматически) ---------- */
grant usage on schema public to anon, authenticated, service_role;
grant select on public.cars, public.settings to anon;
grant insert on public.leads to anon;
grant select, insert, update, delete on public.cars, public.cars_private, public.leads, public.settings to authenticated;
grant select on public.admins to authenticated;
grant all on public.admins, public.cars, public.cars_private, public.leads, public.settings to service_role;
