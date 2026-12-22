-- Question chatbot (owner, 2026-12-22): a helper beside the question that explains the wording and the rules.
-- Conversations are NOT stored. Stored: a daily message count per user, the feedback at the end of a chat, and the
-- video-solution requests that good feedback earns ("בקשת פתרון מלא מהמחבר").

-- ---------------------------------------------------------------- daily usage
create table public.chat_usage (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null default (now() at time zone 'Asia/Jerusalem')::date,
  messages integer not null default 0,
  primary key (user_id, day)
);

-- Takes one message from today's allowance (profiles.daily_chat_limit, 30 by default).
-- Returns the messages left after this one, or -1 when the allowance is used up (nothing is counted then).
-- Only for a user who may open the exercise of the part.
create or replace function public.chat_take(p_part text)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_limit integer;
  v_used integer;
  v_day date := (now() at time zone 'Asia/Jerusalem')::date;
begin
  if v_uid is null then return -1; end if;
  if not exists (select 1 from public.exercise_parts pt where pt.id = p_part and public.can_view_exercise(pt.exercise_id)) then
    return -1;
  end if;
  select daily_chat_limit into v_limit from public.profiles where id = v_uid and not locked;
  if v_limit is null then return -1; end if;
  insert into public.chat_usage (user_id, day, messages) values (v_uid, v_day, 0)
    on conflict (user_id, day) do nothing;
  select messages into v_used from public.chat_usage where user_id = v_uid and day = v_day for update;
  if v_used >= v_limit then return -1; end if;
  update public.chat_usage set messages = messages + 1 where user_id = v_uid and day = v_day;
  return v_limit - v_used - 1;
end;
$$;

-- What the helper may know about a part: the stem, the part's question and the steps' names ("what" only: no
-- numbers, no formulas, no final answer). Only for a user who may open the exercise.
create or replace function public.chat_context(p_part text)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'exercise_id', e.id,
    'label', pt.label,
    'stem', e.stem,
    'question', pt.question,
    'concepts', to_jsonb(e.concepts),
    'steps', coalesce((select jsonb_agg(s->>'what') from jsonb_array_elements(a.solution) s where s ? 'what'), '[]'::jsonb)
  )
  from public.exercise_parts pt
  join public.exercises e on e.id = pt.exercise_id
  left join public.part_answers a on a.part_id = pt.id
  where pt.id = p_part and public.can_view_exercise(e.id);
$$;

-- ---------------------------------------------------------------- feedback and rewards
create type public.feedback_status as enum ('new', 'rewarded', 'dismissed');

create table public.chat_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,
  exercise_id text references public.exercises (id) on delete set null,
  improve text,
  keep text,
  status public.feedback_status not null default 'new',
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  check (coalesce(length(improve), 0) + coalesce(length(keep), 0) between 1 and 4000)
);
create index chat_feedback_status_idx on public.chat_feedback (status, created_at desc);
create index chat_feedback_user_idx on public.chat_feedback (user_id);
create index chat_feedback_exercise_idx on public.chat_feedback (exercise_id);

create type public.video_status as enum ('open', 'sent');

create table public.video_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  exercise_id text not null references public.exercises (id) on delete cascade,
  status public.video_status not null default 'open',
  video_url text,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  unique (user_id, exercise_id)
);
create index video_requests_status_idx on public.video_requests (status, created_at);

-- Rewarded feedback minus requests already made.
create or replace function public.video_credits()
returns integer
language sql stable security definer set search_path = ''
as $$
  select (select count(*) from public.chat_feedback where user_id = auth.uid() and status = 'rewarded')::integer
       - (select count(*) from public.video_requests where user_id = auth.uid())::integer;
$$;

create or replace function public.submit_chat_feedback(p_exercise text, p_improve text, p_keep text)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if not public.can_view_exercise(p_exercise) then raise exception 'not allowed'; end if;
  -- at most 5 feedbacks a day, so the reward cannot be farmed
  if (select count(*) from public.chat_feedback where user_id = auth.uid() and created_at > now() - interval '1 day') >= 5 then
    raise exception 'too many';
  end if;
  insert into public.chat_feedback (user_id, exercise_id, improve, keep)
    values (auth.uid(), p_exercise, nullif(btrim(left(p_improve, 2000)), ''), nullif(btrim(left(p_keep, 2000)), ''));
end;
$$;

create or replace function public.request_solution_video(p_exercise text)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if not public.can_view_exercise(p_exercise) then raise exception 'not allowed'; end if;
  perform 1 from public.profiles where id = auth.uid() for update; -- one request at a time per user
  if public.video_credits() < 1 then raise exception 'no credit'; end if;
  insert into public.video_requests (user_id, exercise_id) values (auth.uid(), p_exercise);
end;
$$;

-- Admin: feedback to review, with the student's email.
create or replace function public.admin_list_feedback()
returns table (id uuid, email text, exercise_id text, improve text, keep text, status public.feedback_status, created_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select f.id, p.email, f.exercise_id, f.improve, f.keep, f.status, f.created_at
  from public.chat_feedback f left join public.profiles p on p.id = f.user_id
  where public.is_admin()
  order by (f.status = 'new') desc, f.created_at desc
  limit 300;
$$;

create or replace function public.admin_review_feedback(p_id uuid, p_reward boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  update public.chat_feedback
     set status = case when p_reward then 'rewarded'::public.feedback_status else 'dismissed'::public.feedback_status end,
         reviewed_at = now()
   where id = p_id and status = 'new';
end;
$$;

create or replace function public.admin_list_video_requests()
returns table (id uuid, email text, exercise_id text, source_label text, status public.video_status, video_url text, created_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select r.id, p.email, r.exercise_id, e.source_label, r.status, r.video_url, r.created_at
  from public.video_requests r
  join public.profiles p on p.id = r.user_id
  join public.exercises e on e.id = r.exercise_id
  where public.is_admin()
  order by (r.status = 'open') desc, r.created_at;
$$;

create or replace function public.admin_send_video(p_id uuid, p_url text)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  if p_url !~ '^https://' then raise exception 'bad url'; end if;
  update public.video_requests set status = 'sent', video_url = p_url, sent_at = now() where id = p_id;
end;
$$;

-- ---------------------------------------------------------------- RLS and grants
alter table public.chat_usage enable row level security;
alter table public.chat_feedback enable row level security;
alter table public.video_requests enable row level security;

create policy "chat usage: own" on public.chat_usage for select to authenticated using (user_id = (select auth.uid()));
create policy "feedback: own" on public.chat_feedback for select to authenticated using (user_id = (select auth.uid()));
create policy "video requests: own" on public.video_requests for select to authenticated using (user_id = (select auth.uid()));

grant select on public.chat_usage, public.chat_feedback, public.video_requests to authenticated;
grant select, insert, update, delete on public.chat_usage, public.chat_feedback, public.video_requests to service_role;

revoke execute on function public.chat_take(text) from public, anon;
revoke execute on function public.chat_context(text) from public, anon;
revoke execute on function public.video_credits() from public, anon;
revoke execute on function public.submit_chat_feedback(text, text, text) from public, anon;
revoke execute on function public.request_solution_video(text) from public, anon;
revoke execute on function public.admin_list_feedback() from public, anon;
revoke execute on function public.admin_review_feedback(uuid, boolean) from public, anon;
revoke execute on function public.admin_list_video_requests() from public, anon;
revoke execute on function public.admin_send_video(uuid, text) from public, anon;
grant execute on function public.chat_take(text) to authenticated;
grant execute on function public.chat_context(text) to authenticated;
grant execute on function public.video_credits() to authenticated;
grant execute on function public.submit_chat_feedback(text, text, text) to authenticated;
grant execute on function public.request_solution_video(text) to authenticated;
grant execute on function public.admin_list_feedback() to authenticated;
grant execute on function public.admin_review_feedback(uuid, boolean) to authenticated;
grant execute on function public.admin_list_video_requests() to authenticated;
grant execute on function public.admin_send_video(uuid, text) to authenticated;
