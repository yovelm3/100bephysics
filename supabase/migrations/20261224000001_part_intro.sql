-- The text the exam prints before a part ("ענו על שני תת-הסעיפים..."), shown in bold above the part (owner, 2026-12-22;
-- migration approved 2026-12-24). Readable like the rest of the part row (same RLS and grants as exercise_parts).
alter table public.exercise_parts add column if not exists intro text;
