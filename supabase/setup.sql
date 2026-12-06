-- Damke Auto: полная настройка базы. Вставьте целиком в Supabase → SQL Editor → Run.
-- Если база уже создана этим файлом раньше — запускайте только migrations/002_grants_lead_photos.sql.

-- Damke Auto: схема базы для Supabase.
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


insert into public.cars (id, status, price, data, created_at, updated_at, sold_at) values ('camry-70-2019', 'sale', 21500, '{"brand":"Toyota","model":"Camry 70","year":2019,"engine":2.5,"fuel":"Бензин","transmission":"Автомат","drive":"Передний","body":"Седан","color":"Белый перламутр","steering":"Левый","mileage":98000,"deal":{"cash":true,"exchange":true,"credit":true},"urgent":false,"reelUrl":"","demoVideo":true,"photos":[{"src":"cars/c70-1.jpg","watermarked":false},{"src":"cars/c70-2.jpg","watermarked":false},{"src":"cars/c70-3.jpg","watermarked":false}],"comment":{"body":"Родной окрас по кругу, кроме заднего бампера (подкрас после парковки). Толщиномер покажем на месте.","engine":"Двигатель и коробка в отличном состоянии, масло не берёт. ТО у официального дилера каждые 10 000 км.","legal":"Учёт КР, один хозяин, без залогов и ограничений. Генеральная доверенность не нужна — оформление напрямую.","general":"Ухоженная «семидесятка» для семьи: тихая, экономичная, без вложений."}}'::jsonb, '2026-11-24T16:50:44.209Z', '2026-12-04T16:50:44.210Z', null);
insert into public.cars_private (car_id, owner_price, owner, lead_id) values ('camry-70-2019', 20500, '{"name":"Нурлан","phone":"996555112233"}'::jsonb, null);
insert into public.cars (id, status, price, data, created_at, updated_at, sold_at) values ('kia-k5-2021', 'reserved', 17800, '{"brand":"Kia","model":"K5","year":2021,"engine":2,"fuel":"Газ / бензин","transmission":"Автомат","drive":"Передний","body":"Седан","color":"Серый графит","steering":"Левый","mileage":74000,"deal":{"cash":true,"exchange":false,"credit":true},"urgent":false,"reelUrl":"","demoVideo":true,"photos":[{"src":"cars/k5-1.jpg","watermarked":false},{"src":"cars/k5-2.jpg","watermarked":false},{"src":"cars/k5-3.jpg","watermarked":false}],"comment":{"body":"Кузов без ДТП, пара сколов на капоте. Салон чистый, кожа без потёртостей.","engine":"Заводское ГБО (LPI), расход газа ~10 л/100 км. Мотор работает ровно.","legal":"Учёт КР с 2022 года, документы в порядке, проверено по базе.","general":"Экономичный седан на газу — отличный вариант для города и такси-комфорт."}}'::jsonb, '2026-11-16T16:50:44.210Z', '2026-12-05T16:50:44.210Z', null);
insert into public.cars_private (car_id, owner_price, owner, lead_id) values ('kia-k5-2021', 17000, '{"name":"Айбек","phone":"996700445566"}'::jsonb, null);
insert into public.cars (id, status, price, data, created_at, updated_at, sold_at) values ('sonata-dn8-2020', 'sold', 15900, '{"brand":"Hyundai","model":"Sonata DN8","year":2020,"engine":2,"fuel":"Газ / бензин","transmission":"Автомат","drive":"Передний","body":"Седан","color":"Белый","steering":"Левый","mileage":120000,"deal":{"cash":true,"exchange":true,"credit":false},"urgent":false,"reelUrl":"","demoVideo":true,"photos":[{"src":"cars/dn8-1.jpg","watermarked":false},{"src":"cars/dn8-2.jpg","watermarked":false},{"src":"cars/dn8-3.jpg","watermarked":false}],"comment":{"body":"Перекрашено левое заднее крыло, остальное родное.","engine":"Мотор и АКПП без замечаний, ГБО обслужено.","legal":"Учёт КР, чистая.","general":"Продана за 9 дней после выхода обзора."}}'::jsonb, '2026-11-20T16:50:44.210Z', '2026-12-02T16:50:44.210Z', '2026-12-02T16:50:44.210Z');
insert into public.cars_private (car_id, owner_price, owner, lead_id) values ('sonata-dn8-2020', 15200, '{"name":"Эрмек","phone":"996772778899"}'::jsonb, null);
insert into public.cars (id, status, price, data, created_at, updated_at, sold_at) values ('lexus-rx350-2016', 'sale', 33500, '{"brand":"Lexus","model":"RX 350","year":2016,"engine":3.5,"fuel":"Бензин","transmission":"Автомат","drive":"Полный","body":"Кроссовер","color":"Чёрный","steering":"Левый","mileage":142000,"deal":{"cash":true,"exchange":true,"credit":true},"urgent":false,"reelUrl":"","demoVideo":true,"photos":[{"src":"cars/rx-1.jpg","watermarked":false},{"src":"cars/rx-2.jpg","watermarked":false},{"src":"cars/rx-3.jpg","watermarked":false}],"comment":{"body":"Кузов в хорошем состоянии, полировка свежая. Мелкие следы эксплуатации на порогах.","engine":"V6 3.5 работает идеально, подвеска перебрана полгода назад (чеки есть).","legal":"Учёт КР, второй хозяин. Растаможка и все платежи пройдены.","general":"Надёжный премиальный кроссовер для дороги на Иссык-Куль и в горы."}}'::jsonb, '2026-11-28T16:50:44.210Z', '2026-11-28T16:50:44.210Z', null);
insert into public.cars_private (car_id, owner_price, owner, lead_id) values ('lexus-rx350-2016', 32000, '{"name":"Талант","phone":"996555998877"}'::jsonb, null);
insert into public.cars (id, status, price, data, created_at, updated_at, sold_at) values ('honda-fit-2014', 'sale', 7300, '{"brand":"Honda","model":"Fit Hybrid","year":2014,"engine":1.5,"fuel":"Гибрид","transmission":"Робот","drive":"Передний","body":"Хэтчбек","color":"Синий","steering":"Правый","mileage":165000,"deal":{"cash":true,"exchange":true,"credit":false},"urgent":true,"reelUrl":"","demoVideo":false,"photos":[{"src":"cars/fit-1.jpg","watermarked":false},{"src":"cars/fit-2.jpg","watermarked":false},{"src":"cars/fit-3.jpg","watermarked":false}],"comment":{"body":"Есть мелкие царапины, бампер подкрашен. Не бит по силовым элементам.","engine":"Гибридная батарея проверена на сканере — в норме. Расход 4–5 л/100 км.","legal":"Учёт КР, правый руль. Срочная продажа — хозяин уезжает.","general":"Самый экономичный вариант для города. Торг у машины."}}'::jsonb, '2026-12-03T16:50:44.210Z', '2026-12-03T16:50:44.210Z', null);
insert into public.cars_private (car_id, owner_price, owner, lead_id) values ('honda-fit-2014', 6900, '{"name":"Гулзат","phone":"996709334455"}'::jsonb, null);
insert into public.cars (id, status, price, data, created_at, updated_at, sold_at) values ('lixiang-l7-2023', 'sale', 36900, '{"brand":"LiXiang","model":"L7 Pro","year":2023,"engine":1.5,"fuel":"Гибрид (EREV)","transmission":"Автомат","drive":"Полный","body":"Кроссовер","color":"Серый металлик","steering":"Левый","mileage":38000,"deal":{"cash":true,"exchange":false,"credit":true},"urgent":false,"reelUrl":"","demoVideo":true,"photos":[{"src":"cars/l7-1.jpg","watermarked":false},{"src":"cars/l7-2.jpg","watermarked":false},{"src":"cars/l7-3.jpg","watermarked":false}],"comment":{"body":"Как новая: без окрасов, плёнка на передней части кузова.","engine":"Батарея 100% ёмкости, запас хода на электричестве ~180 км. Русифицирован.","legal":"Учёт КР, первый хозяин в КР, все документы на руках.","general":"Семейный кроссовер с массажем, холодильником и пневмоподвеской."}}'::jsonb, '2026-11-21T16:50:44.210Z', '2026-12-01T16:50:44.210Z', null);
insert into public.cars_private (car_id, owner_price, owner, lead_id) values ('lixiang-l7-2023', 35500, '{"name":"Азамат","phone":"996550667788"}'::jsonb, null);
insert into public.leads (id, car_name, year, price, mileage, tariff, name, phone, comment, status, created_at) values ('lead-demo-1', 'Toyota Prius 30', 2012, 9500, 210000, 'commission', 'Бакыт', '996777123123', 'Машина в Бишкеке, могу пригнать в выходные.', 'new', '2026-12-06T12:02:44.211Z');
insert into public.leads (id, car_name, year, price, mileage, tariff, name, phone, comment, status, created_at) values ('lead-demo-2', 'Mercedes-Benz E 200', 2017, 26000, 96000, 'review', 'Алина', '996555404040', '', 'in_work', '2026-12-05T04:50:44.211Z');

/* ---------- Права для API (в новых проектах не выдаются автоматически) ---------- */
grant usage on schema public to anon, authenticated, service_role;
grant select on public.cars, public.settings to anon;
grant insert on public.leads to anon;
grant select, insert, update, delete on public.cars, public.cars_private, public.leads, public.settings to authenticated;
grant select on public.admins to authenticated;
grant all on public.admins, public.cars, public.cars_private, public.leads, public.settings to service_role;
