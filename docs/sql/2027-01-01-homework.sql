-- שיעורי בית והגשות. יש להריץ פעם אחת ב-SQL של Lovable Cloud. עד אז המסך "שיעורי בית" מציג הודעה מתאימה.
-- כל טבלה: RLS פעיל, בעלות דרך classes.owner_id, בלי גישת anon.

create table if not exists public.homework_assignments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  title text not null,
  subject text not null default '',
  type text not null default 'homework' check (type in ('homework','exam','project','quiz')),
  due_date date not null,
  description text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists homework_assignments_class_idx on public.homework_assignments (class_id, due_date desc);
alter table public.homework_assignments enable row level security;
drop policy if exists homework_assignments_owner_all on public.homework_assignments;
create policy homework_assignments_owner_all on public.homework_assignments for all to authenticated
  using (exists (select 1 from public.classes c where c.id = homework_assignments.class_id and c.owner_id = auth.uid()))
  with check (exists (select 1 from public.classes c where c.id = homework_assignments.class_id and c.owner_id = auth.uid()));
revoke all on public.homework_assignments from anon;
grant select, insert, update, delete on public.homework_assignments to authenticated;

-- שורה קיימת = התלמיד הגיש
create table if not exists public.homework_submissions (
  assignment_id uuid not null references public.homework_assignments(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  submitted_at timestamptz not null default now(),
  primary key (assignment_id, student_id)
);
create index if not exists homework_submissions_student_idx on public.homework_submissions (student_id);
alter table public.homework_submissions enable row level security;
drop policy if exists homework_submissions_owner_all on public.homework_submissions;
create policy homework_submissions_owner_all on public.homework_submissions for all to authenticated
  using (exists (
    select 1 from public.homework_assignments a join public.classes c on c.id = a.class_id
    where a.id = homework_submissions.assignment_id and c.owner_id = auth.uid()))
  with check (exists (
    select 1 from public.homework_assignments a
    join public.classes c on c.id = a.class_id
    join public.students s on s.class_id = a.class_id
    where a.id = homework_submissions.assignment_id and s.id = homework_submissions.student_id and c.owner_id = auth.uid()));
revoke all on public.homework_submissions from anon;
grant select, insert, update, delete on public.homework_submissions to authenticated;

notify pgrst, 'reload schema';
