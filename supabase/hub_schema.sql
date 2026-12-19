-- Linguistico V2 account hub. Run ONLY in a dedicated Linguistico Supabase project.
-- Separate from Hello Earth / WILKOEK. No AI prompts or personal data are exported.
-- Requires Supabase Auth. All exposed tables have owner-scoped Row Level Security.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 email text not null,
 full_name text not null check(char_length(full_name) between 2 and 100),
 phone text not null default '',
 role text not null default 'student' check(role in ('student','teacher')),
 level text check(level is null or level='' or level in ('A1','A2','B1','B2','C1','C2')),
 goals text not null default '',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.teacher_access (
 id uuid primary key default gen_random_uuid(),
 student_id uuid not null references auth.users(id) on delete cascade,
 teacher_id uuid not null references auth.users(id) on delete cascade,
 active boolean not null default true,
 created_at timestamptz not null default now(),
 unique(student_id,teacher_id),
 check(student_id<>teacher_id)
);
create table if not exists public.learners (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 linked_user_id uuid references auth.users(id) on delete set null,
 full_name text not null check(char_length(full_name) between 2 and 100),
 email text not null default '',
 phone text not null default '',
 level text not null default '',
 goals text not null default '',
 created_at timestamptz not null default now()
);
create table if not exists public.learning_plans (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 learner_id uuid references public.learners(id) on delete set null,
 title text not null,
 level text not null default '',
 goal text not null default '',
 next_steps text not null default '',
 curriculum text not null default '',
 latest_insight text not null default '',
 status text not null default 'active' check(status in ('active','paused','completed')),
 created_at timestamptz not null default now()
);
create table if not exists public.lesson_entries (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 learner_id uuid references public.learners(id) on delete set null,
 plan_id uuid references public.learning_plans(id) on delete set null,
 title text not null,
 starts_at timestamptz,
 summary text not null default '',
 insights text not null default '',
 homework text not null default '',
 calendar_ref text not null default '',
 shared_with_student boolean not null default false,
 created_at timestamptz not null default now()
);
create table if not exists public.resource_requests (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 learner_id uuid references public.learners(id) on delete set null,
 plan_id uuid references public.learning_plans(id) on delete set null,
 title text not null,
 kind text not null default 'lesson' check(kind in ('lesson','comprehension','worksheet','homework','test','learning_plan','other')),
 prompt text not null default '',
 result text not null default '',
 status text not null default 'draft' check(status in ('draft','review','ready','archived')),
 created_at timestamptz not null default now()
);
create table if not exists public.search_history (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 query text not null check(char_length(query)<=200),
 category text not null default 'general',
 created_at timestamptz not null default now()
);

create index if not exists idx_students_owner on public.learners(owner_id);
create index if not exists idx_students_linked on public.learners(linked_user_id);
create index if not exists idx_teacher_access_teacher on public.teacher_access(teacher_id,student_id) where active;
create index if not exists idx_plans_owner on public.learning_plans(owner_id,created_at desc);
create index if not exists idx_lessons_owner on public.lesson_entries(owner_id,created_at desc);
create index if not exists idx_resources_owner on public.resource_requests(owner_id,created_at desc);
create index if not exists idx_history_owner on public.search_history(owner_id,created_at desc);

alter table public.profiles enable row level security;
alter table public.teacher_access enable row level security;
alter table public.learners enable row level security;
alter table public.learning_plans enable row level security;
alter table public.lesson_entries enable row level security;
alter table public.resource_requests enable row level security;
alter table public.search_history enable row level security;

-- Student explicitly grants permission by creating an access row.
-- This creates no permission for a teacher to edit a student's private account.
create policy "student or chosen teacher reads grant"
 on public.teacher_access for select to authenticated
 using (student_id=(select auth.uid()) or teacher_id=(select auth.uid()));
create policy "student grants teacher access"
 on public.teacher_access for insert to authenticated
 with check (student_id=(select auth.uid()) and exists(
 select 1 from public.profiles p where p.id=student_id and p.role='student'
));
create policy "student can revoke own grant"
 on public.teacher_access for delete to authenticated
 using (student_id=(select auth.uid()));
create policy "student updates own grant"
 on public.teacher_access for update to authenticated
 using (student_id=(select auth.uid()))
 with check (student_id=(select auth.uid()));

create policy "profile read self or approved teacher"
 on public.profiles for select to authenticated
 using (
   id=(select auth.uid()) or exists (
    select 1 from public.teacher_access g
    where g.student_id=profiles.id and g.teacher_id=(select auth.uid()) and g.active
   )
 );
create policy "profile insert self"
 on public.profiles for insert to authenticated
 with check (id=(select auth.uid()) and email=(select auth.jwt()->>'email'));
create policy "profile update self"
 on public.profiles for update to authenticated
 using (id=(select auth.uid()))
 with check (id=(select auth.uid()) and email=(select auth.jwt()->>'email'));

-- A teacher may only link a learner to a registered account when that
-- registered user has explicitly granted teacher access.
create policy "learner read owner or linked account"
 on public.learners for select to authenticated
 using (owner_id=(select auth.uid()) or (
  linked_user_id=(select auth.uid()) and exists(
   select 1 from public.teacher_access g
   where g.student_id=(select auth.uid()) and g.teacher_id=learners.owner_id and g.active
  )
 ));
create policy "teacher create learner"
 on public.learners for insert to authenticated
 with check (
 owner_id=(select auth.uid())
 and exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='teacher')
 and (linked_user_id is null or exists (
   select 1 from public.teacher_access g
   where g.teacher_id=(select auth.uid()) and g.student_id=linked_user_id and g.active
 ))
 );
create policy "teacher update learner"
 on public.learners for update to authenticated
 using (owner_id=(select auth.uid()))
 with check (
 owner_id=(select auth.uid())
 and exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='teacher')
 and (linked_user_id is null or exists (
  select 1 from public.teacher_access g
  where g.teacher_id=(select auth.uid()) and g.student_id=linked_user_id and g.active
 ))
 );
create policy "teacher delete learner"
 on public.learners for delete to authenticated
 using (owner_id=(select auth.uid()));

create policy "plan read own or explicitly linked learner"
 on public.learning_plans for select to authenticated
 using (owner_id=(select auth.uid()) or exists (
  select 1 from public.learners l where l.id=learning_plans.learner_id and l.linked_user_id=(select auth.uid())
  and exists(select 1 from public.teacher_access g where g.student_id=(select auth.uid()) and g.teacher_id=learning_plans.owner_id and g.active)
 ));
create policy "plan create owner"
 on public.learning_plans for insert to authenticated
 with check (owner_id=(select auth.uid()) and (
  learner_id is null or exists(select 1 from public.learners l where l.id=learner_id and l.owner_id=(select auth.uid()))
 ));
create policy "plan update owner"
 on public.learning_plans for update to authenticated
 using(owner_id=(select auth.uid()))
 with check(owner_id=(select auth.uid()) and (
  learner_id is null or exists(select 1 from public.learners l where l.id=learner_id and l.owner_id=(select auth.uid()))
 ));
create policy "plan delete owner"
 on public.learning_plans for delete to authenticated
 using(owner_id=(select auth.uid()));

create policy "lesson read owner or explicitly shared"
 on public.lesson_entries for select to authenticated
 using (owner_id=(select auth.uid()) or
 (shared_with_student and exists(
   select 1 from public.learners l where l.id=lesson_entries.learner_id and l.linked_user_id=(select auth.uid())
   and exists(select 1 from public.teacher_access g where g.student_id=(select auth.uid()) and g.teacher_id=lesson_entries.owner_id and g.active)
 )));
create policy "lesson create owner"
 on public.lesson_entries for insert to authenticated
 with check (owner_id=(select auth.uid()) and (
 learner_id is null or exists(select 1 from public.learners l where l.id=learner_id and l.owner_id=(select auth.uid()))
 ) and (
 plan_id is null or exists(select 1 from public.learning_plans p where p.id=plan_id and p.owner_id=(select auth.uid()))
 ));
create policy "lesson update owner"
 on public.lesson_entries for update to authenticated
 using(owner_id=(select auth.uid()))
 with check(owner_id=(select auth.uid()) and (
 learner_id is null or exists(select 1 from public.learners l where l.id=learner_id and l.owner_id=(select auth.uid()))
 ) and (
 plan_id is null or exists(select 1 from public.learning_plans p where p.id=plan_id and p.owner_id=(select auth.uid()))
 ));
create policy "lesson delete owner"
 on public.lesson_entries for delete to authenticated using(owner_id=(select auth.uid()));

create policy "resource read own"
 on public.resource_requests for select to authenticated using(owner_id=(select auth.uid()));
create policy "resource create own"
 on public.resource_requests for insert to authenticated with check(owner_id=(select auth.uid()) and (
 learner_id is null or exists(select 1 from public.learners l where l.id=learner_id and l.owner_id=(select auth.uid()))
 ) and (
 plan_id is null or exists(select 1 from public.learning_plans p where p.id=plan_id and p.owner_id=(select auth.uid()))
 ));
create policy "resource update own"
 on public.resource_requests for update to authenticated
 using(owner_id=(select auth.uid()))
 with check(owner_id=(select auth.uid()) and (
  learner_id is null or exists(select 1 from public.learners l where l.id=learner_id and l.owner_id=(select auth.uid()))
 ) and (
  plan_id is null or exists(select 1 from public.learning_plans p where p.id=plan_id and p.owner_id=(select auth.uid()))
 ));
create policy "resource delete own"
 on public.resource_requests for delete to authenticated using(owner_id=(select auth.uid()));

create policy "search read own"
 on public.search_history for select to authenticated using(owner_id=(select auth.uid()));
create policy "search create own"
 on public.search_history for insert to authenticated with check(owner_id=(select auth.uid()));
create policy "search delete own"
 on public.search_history for delete to authenticated using(owner_id=(select auth.uid()));

-- RLS is the actual privacy boundary. No public/anon access to private rows.
revoke all on all tables in schema public from anon;
grant usage on schema public to authenticated;
grant select,insert,update,delete on
 public.profiles,public.teacher_access,public.learners,
 public.learning_plans,public.lesson_entries,public.resource_requests,
 public.search_history to authenticated;
