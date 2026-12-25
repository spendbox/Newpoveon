-- SQL 51: A text chat with Pove now uses 3 minutes (was 2). You can still change it in Admin,
-- under "Price of calls" -> "Minutes per text chat". Safe to run more than once.
alter table public.booking_settings alter column pove_chat_minutes set default 3;
update public.booking_settings set pove_chat_minutes = 3 where id = 1 and pove_chat_minutes = 2;
