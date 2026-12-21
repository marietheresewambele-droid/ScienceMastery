-- Let admins delete flashcards that students have already studied.
-- Previously student_attempts.question_id had a plain foreign key (no ON DELETE action), so
-- deleting an answered card failed with 23503. Attempts now keep their row (date, mode,
-- outcome, rating, hints) when the card is deleted, with question_id set to null, so a
-- student's activity counts and streaks are unchanged. Per-card state and bookmarks already
-- cascade and are removed with the card.

alter table public.student_attempts
  alter column question_id drop not null;

alter table public.student_attempts
  drop constraint if exists student_attempts_question_id_fkey;

alter table public.student_attempts
  add constraint student_attempts_question_id_fkey
  foreign key (question_id) references public.question_catalog(id) on delete set null;
