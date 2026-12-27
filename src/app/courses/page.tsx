"use client";

/* The choice is seeded from saved courses once they have loaded from localStorage. */
/* eslint-disable react-hooks/set-state-in-effect */
import Link from "next/link";
import { useEffect, useState } from "react";
import { LineIcon } from "@/components/revision/AchievementBadge";
import Hero from "@/components/shared/Hero";
import SiteHeader from "@/components/shared/SiteHeader";
import { SUBJECTS } from "@/data/topics/registry";
import { useBoards } from "@/lib/boards";
import { AQA, DEFAULT_BOARD, boardPath, listNames } from "@/lib/boardTopics";
import { PATHWAY_NAMES, SUBJECT_NAMES, addCourse, boardName, courseId, removeCourse, useCourses, type CoursePathway, type CourseTier } from "@/lib/courses";
import { useQuestionBank, visibleForCourse } from "@/lib/questionBank";
import { SUBJECT_STYLE } from "@/lib/subjectStyle";

const PATHWAYS: { id: CoursePathway; label: string; hint: string }[] = [
  { id: "triple", label: "Triple", hint: "Three separate GCSEs" },
  { id: "combined", label: "Combined", hint: "Worth two GCSEs" },
];
const TIERS: { id: CourseTier; label: string; hint: string }[] = [
  { id: "Higher", label: "Higher", hint: "Grades 4 to 9" },
  { id: "Foundation", label: "Foundation", hint: "Grades 1 to 5" },
];

function Choice<T extends string>({ legend, options, value, onChange }: { legend: string; options: { id: T; label: string; hint?: string }[]; value: T; onChange: (value: T) => void }) {
  return (
    <div role="group" aria-label={legend} className="min-w-0">
      <p className="text-xs font-bold uppercase tracking-widest text-ink-soft">{legend}</p>
      <div className="mt-2 grid grid-cols-2 gap-3">
        {options.map((option) => {
          const active = option.id === value;
          return (
            <button key={option.id} type="button" aria-pressed={active} onClick={() => onChange(option.id)} className={`rounded-xl border-2 border-ink px-4 py-3 text-left transition hover:-translate-y-0.5 ${active ? "bg-yellow shadow-[3px_3px_0_0_var(--color-ink)]" : "bg-card"}`}>
              <span className="block font-display text-lg font-semibold leading-tight">{option.label}</span>
              {option.hint && <span className="mt-0.5 block text-xs font-semibold text-ink-soft">{option.hint}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function CoursesPage() {
  const { courses, ready } = useCourses();
  const { boards, topics: allTopics } = useBoards();
  const [boardId, setBoardId] = useState(DEFAULT_BOARD);
  const board = boards.find((item) => item.id === boardId) ?? AQA;
  const bank = useQuestionBank({ unfiltered: true, board: board.id });
  const pathways = PATHWAYS.filter((option) => board[option.id]);
  const [wantedPathway, setPathway] = useState<CoursePathway>("triple");
  // A board can have only one of its two courses published.
  const pathway = pathways.some((option) => option.id === wantedPathway) ? wantedPathway : pathways[0].id;
  const [tier, setTier] = useState<CourseTier>("Higher");
  const [seeded, setSeeded] = useState(false);

  useEffect(() => {
    if (!ready || seeded) return;
    setSeeded(true);
    if (courses[0]) {
      setBoardId(courses[0].board);
      setPathway(courses[0].pathway);
      setTier(courses[0].tier);
    }
  }, [ready, seeded, courses]);

  const questions = bank.questions?.filter((question) => visibleForCourse(question, pathway, tier));

  return (
    <main className="min-h-screen bg-cream text-ink">
      <SiteHeader active="courses" />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:py-10">
        <Hero background="var(--color-yellow-soft)" accent="var(--color-yellow)">
          <p className="text-sm font-bold uppercase tracking-widest text-orange-dark">{listNames(boards.map((item) => item.name))} GCSE Science</p>
          <h1 className="mt-1 font-display text-4xl font-bold sm:text-5xl">Courses</h1>
          <p className="mt-4 max-w-md text-base text-ink-soft">Tell us which course you take, then open a science to start revising.</p>
          {courses.length > 0 && <Link href="/dashboard" className="sm-btn mt-6 bg-orange px-6 py-3 text-ink">Go to dashboard →</Link>}
        </Hero>

        <section className="sm-panel mt-8 p-6" aria-labelledby="your-course">
          <h2 id="your-course" className="font-display text-xl font-bold">Which course do you take?</h2>
          {boards.length > 1 && <div className="mt-5"><Choice legend="Exam board" options={boards.map((item) => ({ id: item.id, label: item.name }))} value={board.id} onChange={setBoardId} /></div>}
          <div className="mt-5 grid gap-6 md:grid-cols-2">
            <Choice legend="Course" options={pathways} value={pathway} onChange={setPathway} />
            <Choice legend="Tier" options={TIERS} value={tier} onChange={setTier} />
          </div>
        </section>

        {bank.error && <p role="alert" className="mt-8 rounded-xl border-2 border-ink bg-orange-soft p-4 text-sm font-semibold text-orange-dark">The questions could not be loaded ({bank.error}). Please refresh to try again.</p>}

        <section className="mt-10" aria-labelledby="sciences">
          <h2 id="sciences" className="font-display text-2xl font-bold">Pick a science</h2>
          <div className="mt-4 grid gap-6 lg:grid-cols-3">
            {SUBJECTS.map(({ id: subject, name }) => {
              const style = SUBJECT_STYLE[subject];
              const draft = { qualification: "GCSE", subject, board: board.id, pathway, tier } as const;
              const id = courseId(draft);
              const saved = courses.some((course) => course.id === id);
              // Leave out topics with no questions on the chosen course.
              const topics = allTopics.filter((topic) => topic.boardId === board.id && topic.subject === subject && !(topic.separateOnly && pathway === "combined") && (!questions || questions.some((q) => q.subject === subject && q.topicSlug === topic.id)));
              return (
                <article key={subject} className="sm-panel flex flex-col overflow-hidden">
                  <div className={`flex items-center gap-3 border-b-2 border-ink px-5 py-4 ${style.soft}`}>
                    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-card ${style.text}`}><LineIcon id={style.icon} className="h-6 w-6" /></span>
                    <div className="min-w-0">
                      <h3 className="font-display text-xl font-bold leading-tight">{name}</h3>
                      <p className="text-xs font-semibold text-ink-soft">{PATHWAY_NAMES[pathway]} · {tier}</p>
                    </div>
                  </div>
                  <ol className="flex-1 px-3 py-3">
                    {topics.map((topic) => (
                      <li key={topic.id}>
                        <Link href={topic.route} className="group flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-cream-soft">
                          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold ${style.soft} ${style.text}`}>{topic.topicNumber?.replace(/\D+/g, "")}</span>
                          <span className="min-w-0 flex-1 text-sm font-bold leading-snug">{topic.title}</span>
                          <span aria-hidden="true" className="text-ink-soft transition group-hover:translate-x-0.5">→</span>
                        </Link>
                      </li>
                    ))}
                  </ol>
                  <div className="flex flex-wrap gap-3 border-t-2 border-ink/10 p-5">
                    <Link href={`${boardPath(board.id, `/${subject}`)}?pathway=${pathway}&tier=${tier}`} className={`sm-btn px-5 py-2.5 text-sm text-ink ${style.bar}`}>Open {name}</Link>
                    <button type="button" aria-pressed={saved} aria-label={saved ? `Remove ${name} from my dashboard` : `Add ${name} to my dashboard`} onClick={() => (saved ? removeCourse(id) : addCourse(draft))} className={`sm-btn px-4 py-2.5 text-sm text-ink ${saved ? "bg-yellow" : "bg-card"}`}>
                      {saved ? "✓ On dashboard" : "+ Dashboard"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {courses.length > 0 && (
          <section className="sm-panel mt-10 p-6" aria-labelledby="saved-courses">
            <h2 id="saved-courses" className="font-display text-xl font-bold">On your dashboard</h2>
            <ul className="mt-4 flex flex-wrap gap-3">
              {courses.map((course) => {
                const style = SUBJECT_STYLE[course.subject];
                const label = `${boards.length > 1 ? `${boardName(course.board, boards)} · ` : ""}${PATHWAY_NAMES[course.pathway]} · ${course.tier}`;
                return (
                  <li key={course.id} className={`flex items-center gap-2 rounded-xl border-2 border-ink py-1.5 pl-3 pr-1.5 text-sm ${style.soft}`}>
                    <span className={style.text}><LineIcon id={style.icon} className="h-5 w-5" /></span>
                    <span><strong className="font-display font-semibold">{SUBJECT_NAMES[course.subject]}</strong> <span className="text-ink-soft">{label}</span></span>
                    <button type="button" onClick={() => removeCourse(course.id)} aria-label={`Remove ${SUBJECT_NAMES[course.subject]} ${label}`} className="flex h-7 w-7 items-center justify-center rounded-full font-bold text-ink-soft hover:bg-card hover:text-orange-dark">✕</button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
