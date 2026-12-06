// Клиент Supabase. Если ключи не заданы — сайт работает в демо-режиме на localStorage.
// Ключи кладутся в файл .env.local (см. .env.example):
//   VITE_SUPABASE_URL=https://xxxx.supabase.co
//   VITE_SUPABASE_ANON_KEY=sb_publishable_...  (публичный ключ — его можно отдавать в браузер)
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = url && key ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } }) : null;

export const PHOTO_BUCKET = 'car-photos'; // фото авто в каталоге — публичные
export const LEAD_PHOTO_BUCKET = 'lead-photos'; // фото из заявок — видит только админ
