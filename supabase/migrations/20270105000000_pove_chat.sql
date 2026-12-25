-- SQL 50: Text chat with Pove.
-- People can now type with Pove instead of calling. A chat uses a fixed number of minutes
-- (2 to start with), however long it lasts, until Pove gives his advice.
--  * dr_pove_calls.mode: 'call' (talking, as before) or 'chat' (typing).
--  * booking_settings.pove_chat_minutes: how many minutes one chat uses. Change it in Admin → Pove.
-- Safe to run more than once.

alter table public.dr_pove_calls add column if not exists mode text not null default 'call';
alter table public.dr_pove_calls drop constraint if exists dr_pove_calls_mode_check;
alter table public.dr_pove_calls add constraint dr_pove_calls_mode_check check (mode in ('call', 'chat'));

alter table public.booking_settings add column if not exists pove_chat_minutes integer not null default 2;
alter table public.booking_settings drop constraint if exists booking_settings_pove_chat_minutes_check;
alter table public.booking_settings add constraint booking_settings_pove_chat_minutes_check check (pove_chat_minutes between 0 and 60);
