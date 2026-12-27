-- One question bank, many exam boards.
--
-- A question is stored once in question_catalog. question_placements says where it appears: one row per
-- exam board, with that board's topic, subtopic, coverage (Combined / Triple only), tier and published state.
--
-- This migration only adds to the database. The columns it supersedes on question_catalog (subtopic_id,
-- qualification, tier, active) stay, and triggers keep them equal to the AQA placement in both directions,
-- so the version of the site from before exam boards keeps working against this database.

begin;

-- 1. Exam boards. Combined and Triple are published separately, so one can go live before the other.
create table public.exam_boards (
  id text primary key check (id ~ '^[a-z][a-z0-9-]{1,30}$'),       -- used in web addresses: /edexcel/biology
  code text unique check (code ~ '^[A-Z]{2,6}$'),                  -- prefix of the board's own topic and question IDs
  name text not null check (char_length(name) between 1 and 60),
  combined_published boolean not null default false,
  triple_published boolean not null default false,
  sort_order smallint not null default 100,
  created_at timestamptz not null default now(),
  check (code is not null or id = 'aqa')                           -- only AQA's IDs have no prefix
);

insert into public.exam_boards (id, code, name, combined_published, triple_published, sort_order)
values ('aqa', null, 'AQA', true, true, 1);

-- 2. Every topic belongs to a board. The existing topics are AQA's.
alter table public.topics
  add column board_id text not null default 'aqa' references public.exam_boards(id) on delete restrict,
  add column description text not null default '',
  add column separate_only boolean not null default false;
alter table public.topics drop constraint if exists topics_subject_id_number_key;
alter table public.topics drop constraint if exists topics_subject_id_slug_key;
alter table public.topics
  add constraint topics_board_subject_number_key unique (board_id, subject_id, number),
  add constraint topics_board_subject_slug_key unique (board_id, subject_id, slug);

-- 3. Questions written for another board have IDs like EDX-BIO-T03-Q001 and may have no AQA subtopic.
alter table public.question_catalog drop constraint if exists question_catalog_id_check;
alter table public.question_catalog
  add constraint question_catalog_id_check check (id ~ '^([A-Z]{2,6}-)?(BIO|CHEM|PHYS)-T[0-9]{2}-Q[0-9]{3,}$'),
  alter column subtopic_id drop not null,
  alter column active set default false;

-- 4. Placements.
create table public.question_placements (
  question_id text not null references public.question_catalog(id) on delete cascade,
  board_id text not null references public.exam_boards(id) on delete cascade,
  subtopic_id uuid not null references public.subtopics(id) on delete restrict,
  qualification text not null check (qualification in ('Combined and Separate Science', 'Separate Science only')),
  tier text not null check (tier in ('Foundation and Higher', 'Foundation only', 'Higher only')),
  specification_reference text,
  sort_order integer not null default 0,
  active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (question_id, board_id)
);
create index question_placements_board_idx on public.question_placements(board_id, active);
create index question_placements_subtopic_idx on public.question_placements(subtopic_id);

insert into public.question_placements
  (question_id, board_id, subtopic_id, qualification, tier, specification_reference, sort_order, active)
select id, 'aqa', subtopic_id, qualification, tier, specification_reference, sort_order, active
from public.question_catalog
where subtopic_id is not null;

create trigger question_placements_set_updated_at
  before update on public.question_placements
  for each row execute function public.set_question_catalog_updated_at();

-- A placement's subtopic must belong to the same board and the same subject as the placement.
create or replace function public.check_question_placement()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.subtopics st join public.topics t on t.id = st.topic_id
    where st.id = new.subtopic_id and t.board_id = new.board_id
  ) then
    raise exception 'Subtopic % does not belong to exam board %', new.subtopic_id, new.board_id using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger question_placements_check
  before insert or update of subtopic_id, board_id on public.question_placements
  for each row execute function public.check_question_placement();

-- 5. Keep question_catalog and the AQA placement equal. The depth check stops the two triggers calling each other.
create or replace function public.mirror_catalog_to_aqa_placement()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if pg_trigger_depth() > 1 or new.subtopic_id is null then
    return null;
  end if;
  insert into public.question_placements
    (question_id, board_id, subtopic_id, qualification, tier, specification_reference, sort_order, active)
  values (new.id, 'aqa', new.subtopic_id, new.qualification, new.tier, new.specification_reference, new.sort_order, new.active)
  on conflict (question_id, board_id) do update set
    subtopic_id = excluded.subtopic_id, qualification = excluded.qualification, tier = excluded.tier,
    specification_reference = excluded.specification_reference, sort_order = excluded.sort_order, active = excluded.active;
  return null;
end;
$$;
create trigger question_catalog_mirror_aqa
  after insert or update of subtopic_id, qualification, tier, specification_reference, sort_order, active on public.question_catalog
  for each row execute function public.mirror_catalog_to_aqa_placement();

create or replace function public.mirror_aqa_placement_to_catalog()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if pg_trigger_depth() > 1 then
    return null;
  end if;
  if tg_op = 'DELETE' then
    if old.board_id = 'aqa' then
      update public.question_catalog set subtopic_id = null, active = false where id = old.question_id;
    end if;
  elsif new.board_id = 'aqa' then
    update public.question_catalog set
      subtopic_id = new.subtopic_id, qualification = new.qualification, tier = new.tier,
      specification_reference = new.specification_reference, sort_order = new.sort_order, active = new.active
    where id = new.question_id;
  end if;
  return null;
end;
$$;
create trigger question_placements_mirror_aqa
  after insert or update or delete on public.question_placements
  for each row execute function public.mirror_aqa_placement_to_catalog();

-- 6. The read model: one row per question per board. question_bank is unchanged and stays AQA only.
create view public.board_question_bank with (security_invoker = true) as
select
  q.id,
  q.legacy_id,
  p.board_id,
  s.id as subject,
  t.id as topic_id,
  t.number as topic_number,
  t.name as topic,
  t.slug as topic_slug,
  st.id as subtopic_id,
  st.name as subtopic,
  st.sort_order as subtopic_order,
  p.specification_reference,
  q.question,
  q.model_answer,
  q.marks,
  q.assessment_objective,
  p.qualification,
  p.tier,
  q.grade,
  q.question_type,
  q.key_terms,
  q.source_notes,
  p.sort_order,
  p.active,
  q.created_at,
  q.updated_at
from public.question_placements p
join public.question_catalog q on q.id = p.question_id
join public.subtopics st on st.id = p.subtopic_id
join public.topics t on t.id = st.topic_id
join public.subjects s on s.id = t.subject_id;

-- 7. Access. Students see published boards only; the service-role admin API writes everything.
alter table public.exam_boards enable row level security;
alter table public.question_placements enable row level security;
revoke all on table public.exam_boards, public.question_placements, public.board_question_bank from anon, authenticated;
grant select on table public.exam_boards, public.question_placements, public.board_question_bank to anon, authenticated;
grant select, insert, update, delete on table public.exam_boards, public.question_placements to service_role;
grant select on table public.board_question_bank to service_role;

-- Admins can also read drafts, so they can look through a board on the site before students see it.
create or replace function public.is_site_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$ select exists (select 1 from public.admin_users where user_id = (select auth.uid()) and active) $$;
revoke all on function public.is_site_admin() from public;
grant execute on function public.is_site_admin() to anon, authenticated, service_role;

create policy "published boards are readable" on public.exam_boards for select to anon, authenticated
  using (combined_published or triple_published or (select public.is_site_admin()));

create policy "published placements are readable" on public.question_placements for select to anon, authenticated
  using (active and ((select public.is_site_admin()) or exists (
    select 1 from public.exam_boards b
    where b.id = board_id
      and (b.triple_published or (b.combined_published and qualification = 'Combined and Separate Science'))
  )));

drop policy if exists "topics are readable" on public.topics;
create policy "topics are readable" on public.topics for select to anon, authenticated
  using (exists (select 1 from public.exam_boards b where b.id = board_id));
drop policy if exists "subtopics are readable" on public.subtopics;
create policy "subtopics are readable" on public.subtopics for select to anon, authenticated
  using (exists (select 1 from public.topics t where t.id = topic_id));

-- A question can be read when it is published on at least one board that students can see.
drop policy if exists "active questions are readable" on public.question_catalog;
create policy "active questions are readable" on public.question_catalog for select to anon, authenticated
  using (active or exists (select 1 from public.question_placements p where p.question_id = id));

-- 8. Student analytics counts questions that only appear on other boards too.
create or replace function public.admin_student_analytics(p_top integer default 15)
returns jsonb
language sql
stable
security definer
set search_path = public, auth
as $$
with
top_n as (select greatest(1, least(coalesce(p_top, 15), 50)) as n),
students as (
  select u.id, u.created_at
  from auth.users u
  where not exists (select 1 from public.admin_users au where au.user_id = u.id and au.active)
),
att as (
  select a.* from public.student_attempts a join students s on s.id = a.user_id
),
bank as (
  -- One row per question: its AQA topic when it has one, otherwise the topic on another board.
  select distinct on (id) id, question, subject, topic, subtopic, assessment_objective, marks
  from public.board_question_bank order by id, (board_id <> 'aqa'), board_id
),
q_stats as (
  select
    question_id,
    count(*) as attempts,
    count(distinct user_id) as students,
    count(*) filter (where outcome = 'incorrect') as incorrect,
    count(*) filter (where hints_used > 0) as hinted,
    coalesce(sum(hints_used), 0) as hints_total,
    count(*) filter (where answer_revealed) as revealed
  from att
  group by question_id
),
bm as (
  select b.question_id, count(*) as bookmarks
  from public.student_bookmarks b join students s on s.id = b.user_id
  group by b.question_id
)
select jsonb_build_object(
  'generatedAt', now(),

  'accounts', (
    select jsonb_build_object(
      'total', count(*),
      'new7d', count(*) filter (where created_at > now() - interval '7 days'),
      'new30d', count(*) filter (where created_at > now() - interval '30 days'),
      'withAttempts', (select count(distinct user_id) from att),
      'active7d', (select count(distinct user_id) from att where created_at > now() - interval '7 days'),
      'active30d', (select count(distinct user_id) from att where created_at > now() - interval '30 days'),
      'withBookmarks', (select count(distinct b.user_id) from public.student_bookmarks b join students s on s.id = b.user_id)
    ) from students
  ),

  'attempts', (
    select jsonb_build_object(
      'total', count(*),
      'last7d', count(*) filter (where created_at > now() - interval '7 days'),
      'independentCorrect', count(*) filter (where outcome = 'independent_correct'),
      'supportedCorrect', count(*) filter (where outcome = 'supported_correct'),
      'incorrect', count(*) filter (where outcome = 'incorrect'),
      'withHints', count(*) filter (where hints_used > 0),
      'answerRevealed', count(*) filter (where answer_revealed),
      'avgResponseSeconds', round((avg(response_time_ms) filter (where response_time_ms < 600000) / 1000.0)::numeric, 1),
      'questionsAttempted', count(distinct question_id)
    ) from att
  ),

  'hintLevels', (
    select coalesce(jsonb_agg(jsonb_build_object('hints', h.hints, 'attempts', coalesce(c.n, 0)) order by h.hints), '[]'::jsonb)
    from generate_series(0, 3) as h(hints)
    left join (select hints_used, count(*) as n from att group by hints_used) c on c.hints_used = h.hints
  ),

  'ratings', (
    select coalesce(jsonb_agg(jsonb_build_object('rating', r.rating, 'attempts', coalesce(c.n, 0)) order by r.ord), '[]'::jsonb)
    from (values ('again', 1), ('hard', 2), ('good', 3), ('easy', 4)) as r(rating, ord)
    left join (select rating, count(*) as n from att group by rating) c on c.rating = r.rating
  ),

  'modes', (
    select coalesce(jsonb_agg(jsonb_build_object('mode', mode, 'attempts', n) order by n desc), '[]'::jsonb)
    from (select mode, count(*) as n from att group by mode) m
  ),

  'mastery', (
    select coalesce(jsonb_agg(jsonb_build_object('status', status, 'count', n) order by n desc), '[]'::jsonb)
    from (
      select s.mastery_status as status, count(*) as n
      from public.student_question_state s join students st on st.id = s.user_id
      group by s.mastery_status
    ) m
  ),

  'daily', (
    select coalesce(jsonb_agg(jsonb_build_object('day', d.day::date, 'attempts', coalesce(c.attempts, 0), 'students', coalesce(c.students, 0), 'signups', coalesce(su.n, 0)) order by d.day), '[]'::jsonb)
    from generate_series(current_date - 29, current_date, interval '1 day') as d(day)
    left join (
      select created_at::date as day, count(*) as attempts, count(distinct user_id) as students from att group by 1
    ) c on c.day = d.day::date
    left join (
      select created_at::date as day, count(*) as n from students group by 1
    ) su on su.day = d.day::date
  ),

  'byAssessmentObjective', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'ao', ao, 'attempts', attempts, 'incorrect', incorrect, 'hinted', hinted) order by ao), '[]'::jsonb)
    from (
      select b.assessment_objective as ao, sum(q.attempts) as attempts, sum(q.incorrect) as incorrect, sum(q.hinted) as hinted
      from q_stats q join bank b on b.id = q.question_id group by b.assessment_objective
    ) x
  ),

  'byTopic', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'subject', subject, 'topic', topic, 'attempts', attempts, 'students', students,
      'incorrect', incorrect, 'hinted', hinted, 'questionsAttempted', questions
    ) order by attempts desc), '[]'::jsonb)
    from (
      select b.subject, b.topic, sum(q.attempts) as attempts, sum(q.incorrect) as incorrect,
             sum(q.hinted) as hinted, count(*) as questions,
             (select count(distinct a.user_id) from att a join bank b2 on b2.id = a.question_id
               where b2.subject = b.subject and b2.topic = b.topic) as students
      from q_stats q join bank b on b.id = q.question_id
      group by b.subject, b.topic
    ) x
  ),

  'topHinted', (
    select coalesce(jsonb_agg(row_to_json(x)::jsonb), '[]'::jsonb) from (
      select b.id, b.question, b.subject, b.topic, b.subtopic, q.attempts, q.students, q.hinted,
             q.hints_total as "hintsTotal", q.revealed
      from q_stats q join bank b on b.id = q.question_id
      where q.hinted > 0
      order by q.hinted desc, q.hinted::numeric / q.attempts desc, q.attempts desc
      limit (select n from top_n)
    ) x
  ),

  'topIncorrect', (
    select coalesce(jsonb_agg(row_to_json(x)::jsonb), '[]'::jsonb) from (
      select b.id, b.question, b.subject, b.topic, b.subtopic, q.attempts, q.students, q.incorrect
      from q_stats q join bank b on b.id = q.question_id
      where q.incorrect > 0
      order by q.incorrect desc, q.incorrect::numeric / q.attempts desc, q.attempts desc
      limit (select n from top_n)
    ) x
  ),

  'topBookmarked', (
    select coalesce(jsonb_agg(row_to_json(x)::jsonb), '[]'::jsonb) from (
      select b.id, b.question, b.subject, b.topic, b.subtopic, m.bookmarks
      from bm m join bank b on b.id = m.question_id
      order by m.bookmarks desc, b.id
      limit (select n from top_n)
    ) x
  )
);
$$;

commit;
