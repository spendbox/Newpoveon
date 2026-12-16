@AGENTS.md

## Working with the owner

- The owner doesn't code. Explain in plain, non-technical words.
- Whenever a change needs SQL run (a new file in `supabase/migrations/`), also publish that SQL as an artifact page with a one-tap "Copy SQL" button and short steps (Supabase → SQL Editor → New query → paste → Run), and give the owner the link. Do this every time, without being asked.
- Buying Dr Pove minutes always uses the one shared selector, `src/components/minutes-slider.tsx` (minutes and price centred, quick picks that never wrap). Never build a separate minutes picker; check new ones on a 390px phone screen.
