"use client";

/* Selection is seeded from saved courses once they have loaded from localStorage. */
/* eslint-disable react-hooks/set-state-in-effect */
import Link from "next/link";
import { notFound } from "next/navigation";
import { useEffect, useState } from "react";
import { LineIcon } from "@/components/revision/AchievementBadge";
import Hero from "@/components/shared/Hero";
import { Bar, Ring, pct } from "@/components/shared/Progress";
import SiteHeader from "@/components/shared/SiteHeader";
import { useCompleted } from "@/hooks/useCompleted";
import { useBoards } from "@/lib/boards";
import { AQA, DEFAULT_BOARD, type ExamBoard } from "@/lib/boardTopics";
import { SUBJECT_NAMES, addCourse, courseId, removeCourse, useCourses, type CoursePathway, type CourseTier } from "@/lib/courses";
import { useQuestionBank, visibleForCourse } from "@/lib/questionBank";
import { SUBJECT_STYLE } from "@/lib/subjectStyle";
import type { Subject } from "@/types/questions";

const OPTIONS: { pathway: CoursePathway; tier: CourseTier }[] = [
  { pathway: "triple", tier: "Higher" },
  { pathway: "triple", tier: "Foundation" },
  { pathway: "combined", tier: "Higher" },
  { pathway: "combined", tier: "Foundation" },
];
const optionLabel = (option: { pathway: CoursePathway; tier: CourseTier }) =>
  `${option.pathway === "triple" ? "Triple" : "Combined"} · ${option.tier}`;

/** One science on one exam board. Without a board it is AQA. */
export default function SubjectPage({ subject, board = DEFAULT_BOARD }: { subject: Subject; board?: string }) {
  const { boards, ready } = useBoards();
  const found = boards.find((item) => item.id === board) ?? (board === DEFAULT_BOARD ? AQA : undefined);
  if (!found) {
    if (ready) notFound();
    return <main className="min-h-screen bg-cream p-10 font-display text-ink">Loading…</main>;
  }
  return <SubjectView key={board} subject={subject} board={found} />;
}

function SubjectView({ subject, board }: { subject: Subject; board: ExamBoard }) {
  const options = OPTIONS.filter((option) => board[option.pathway]);
  // Counts follow the course selected in the dropdown, whether or not it is saved yet.
  const { questions: allQuestions, error } = useQuestionBank({ unfiltered: true, board: board.id });
  const { courses, ready } = useCourses();
  const style = SUBJECT_STYLE[subject];
  const name = SUBJECT_NAMES[subject];
  const [selected, setSelected] = useState(options[0]);
  const topics = useBoards().topics.filter((topic) => topic.boardId === board.id && topic.subject === subject && !(topic.separateOnly && selected.pathway === "combined"));
  const questions = allQuestions?.filter((q) => q.subject === subject && visibleForCourse(q, selected.pathway, selected.tier));
  const completed = useCompleted();
  const answered = questions?.filter((q) => completed.has(q.id)).length ?? 0;
  const progress = pct(answered, questions?.length ?? 0);
  const [seeded, setSeeded] = useState(false);
  const [open, setOpen] = useState(false);

  const idFor = (option: (typeof OPTIONS)[number]) => courseId({ qualification: "GCSE", subject, board: board.id, ...option });
  const isSaved = (option: (typeof OPTIONS)[number]) => courses.some((course) => course.id === idFor(option));

  useEffect(() => {
    if (!ready || seeded) return;
    setSeeded(true);
    // The courses page links here with the course chosen there; otherwise open the saved one.
    const params = new URLSearchParams(window.location.search);
    const linked = OPTIONS.filter((option) => board[option.pathway]).find((option) => option.pathway === params.get("pathway") && option.tier === params.get("tier"));
    if (linked) return setSelected(linked);
    const saved = courses.find((course) => course.subject === subject && course.board === board.id && board[course.pathway]);
    if (saved) setSelected({ pathway: saved.pathway, tier: saved.tier });
  }, [ready, seeded, courses, subject, board]);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  const saved = isSaved(selected);
  const toggleSaved = () => (saved ? removeCourse(idFor(selected)) : addCourse({ qualification: "GCSE", subject, board: board.id, ...selected }));

  return (
    <main className="min-h-screen bg-cream text-ink">
      <SiteHeader active="courses" />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:py-10">
        <Hero
          background={style.softFill}
          accent={style.fill}
          aside={
            <div className="sm-panel-sm flex items-center gap-4 p-4 pr-6">
              <Ring value={progress} colour={style.fill}><span className="font-display text-lg font-bold">{progress}%</span></Ring>
              <div>
                <p className="font-display text-lg font-semibold">Your progress</p>
                <p className="text-sm font-semibold text-ink-soft">{questions ? `${answered} of ${questions.length} questions` : error ? "Unavailable" : "Loading…"}</p>
              </div>
            </div>
          }
        >
          <div className="flex items-center gap-4 sm:gap-5">
            <span className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-ink text-white shadow-[3px_3px_0_0_var(--color-ink)] sm:h-20 sm:w-20 ${style.bar}`}><LineIcon id={style.icon} className="h-9 w-9 sm:h-11 sm:w-11" /></span>
            <div className="min-w-0">
              <p className={`text-sm font-bold uppercase tracking-widest ${style.text}`}>{board.name} GCSE</p>
              <h1 className="mt-1 font-display text-4xl font-bold sm:text-5xl">{name}</h1>
            </div>
          </div>
          <div className="relative z-20 mt-6 flex flex-wrap items-center gap-3">
            <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="flex items-center gap-2 rounded-full border-2 border-ink bg-card px-4 py-2 text-sm font-bold">
              {optionLabel(selected)}
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m7 15 5 5 5-5M7 9l5-5 5 5" /></svg>
            </button>
            <button type="button" onClick={toggleSaved} aria-pressed={saved} aria-label={saved ? `Remove ${optionLabel(selected)} from my dashboard` : `Add ${optionLabel(selected)} to my dashboard`} className={`rounded-full border-2 border-ink px-4 py-2 text-sm font-bold transition hover:-translate-y-0.5 ${saved ? "bg-yellow" : "bg-card"}`}>
              {saved ? "✓ On your dashboard" : "+ Add to dashboard"}
            </button>
            {open && <>
              <button type="button" aria-label="Close course menu" className="fixed inset-0 z-10 cursor-default" onClick={() => setOpen(false)} />
              <div role="listbox" aria-label="Course" className="sm-panel absolute left-0 top-full z-20 mt-2 w-72 max-w-[calc(100vw-5rem)] p-3">
                <p className="px-3 pb-1 text-xs font-extrabold uppercase tracking-widest text-ink-soft">Course</p>
                {options.map((option) => {
                  const current = option.pathway === selected.pathway && option.tier === selected.tier;
                  return (
                    <button key={optionLabel(option)} type="button" role="option" aria-selected={current} onClick={() => { setSelected(option); setOpen(false); }} className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left font-semibold hover:bg-cream-soft ${current ? "bg-cream-soft" : ""}`}>
                      <span className="flex items-center gap-2">
                        {optionLabel(option)}
                        {isSaved(option) && <span className="rounded-full border-2 border-ink bg-yellow px-2 py-0.5 text-xs font-bold">Saved</span>}
                      </span>
                      {current && <svg className="h-4 w-4 text-teal-dark" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10" /></svg>}
                    </button>
                  );
                })}
                <Link href="/courses" className="mt-1 block border-t-2 border-ink/10 px-3 pb-1 pt-3 text-sm font-bold text-orange-dark">Browse all courses →</Link>
              </div>
            </>}
          </div>
          {!saved && <p className="mt-3 max-w-md text-sm text-ink-soft">Add this course to your dashboard to practise only its questions.</p>}
          <Link href={`/practice?mode=flashcards&board=${board.id}&subject=${subject}`} className="sm-btn mt-6 bg-orange px-6 py-3 text-ink">Study multiple subtopics →</Link>
        </Hero>

        {error && <p role="alert" className="mt-8 rounded-xl border-2 border-ink bg-orange-soft p-4 text-sm font-semibold text-orange-dark">The questions could not be loaded ({error}). Please refresh to try again.</p>}

        <section className="mt-10" aria-labelledby="topics">
          <h2 id="topics" className="font-display text-2xl font-bold">Topics</h2>
          <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {topics.map((topic) => {
              const own = questions?.filter((q) => q.topicSlug === topic.id);
              const done = own?.filter((q) => completed.has(q.id)).length ?? 0;
              const query = `board=${board.id}&subject=${subject}&topic=${topic.id}`;
              return (
                <article key={topic.id} className="sm-panel flex flex-col overflow-hidden">
                  <Link href={topic.route} className={`group flex items-center gap-3 border-b-2 border-ink px-5 py-3 ${style.soft}`}>
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-card font-display text-lg font-bold ${style.text}`}>{topic.topicNumber?.replace(/\D+/g, "")}</span>
                    <h3 className="min-w-0 flex-1 font-display text-lg font-bold leading-tight">{topic.title}</h3>
                    <span aria-hidden="true" className="font-bold text-ink-soft transition group-hover:translate-x-0.5">→</span>
                  </Link>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="flex-1 text-sm leading-6 text-ink-soft">{topic.description}</p>
                    {own?.length === 0 ? (
                      <p className="mt-5 rounded-xl border-2 border-dashed border-ink/40 bg-cream-soft px-4 py-3 text-sm font-semibold text-ink-soft">No questions for {optionLabel(selected)}.</p>
                    ) : <>
                      <div className="mt-5">
                        <div className="mb-1.5 flex justify-between text-xs font-bold text-ink-soft"><span>{pct(done, own?.length ?? 0)}% done</span><span>{own ? `${done}/${own.length}` : "…"}</span></div>
                        <Bar value={pct(done, own?.length ?? 0)} tone={style.bar} label={`${topic.title} progress`} />
                      </div>
                      <div className="mt-5 grid grid-cols-2 gap-3">
                        <Link href={`/practice?mode=flashcards&${query}`} aria-label={`Practise ${topic.title}`} className={`sm-btn px-4 py-2 text-sm text-ink ${style.bar}`}>Practice</Link>
                        <Link href={`/practice?mode=exam&${query}`} aria-label={`Exam mode for ${topic.title}`} className="sm-btn bg-card px-4 py-2 text-sm text-ink">Exam</Link>
                      </div>
                    </>}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
