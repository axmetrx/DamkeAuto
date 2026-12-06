-- Damke Avto, шаг 2: права для API и фото в заявках.
-- В новых проектах Supabase таблицы не открываются для API автоматически — выдаём права явно.
-- Что именно разрешено каждой строке, по-прежнему решают правила RLS из 001_init.sql.

grant usage on schema public to anon, authenticated, service_role;

grant select on public.cars, public.settings to anon;
grant insert on public.leads to anon;

grant select, insert, update, delete on public.cars, public.cars_private, public.leads, public.settings to authenticated;
grant select on public.admins to authenticated;

grant all on public.admins, public.cars, public.cars_private, public.leads, public.settings to service_role;

/* ---------- Фото от владельца в заявке (до 10) ---------- */
alter table public.leads
  add column if not exists photos jsonb not null default '[]'::jsonb
    check (jsonb_typeof(photos) = 'array' and jsonb_array_length(photos) <= 10);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lead-photos', 'lead-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- посетитель может только загрузить новое фото (перезаписать, прочитать или удалить — нет)
create policy "lead-photos: посетитель загружает" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'lead-photos');
create policy "lead-photos: админ смотрит" on storage.objects
  for select to authenticated using (bucket_id = 'lead-photos' and (select public.is_admin()));
create policy "lead-photos: админ удаляет" on storage.objects
  for delete to authenticated using (bucket_id = 'lead-photos' and (select public.is_admin()));
