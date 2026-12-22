"use client";
/* Client-only localStorage hydration is intentionally performed after mount. */
/* eslint-disable react-hooks/set-state-in-effect, react-hooks/purity, react-hooks/exhaustive-deps */
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AuthButtons } from "@/components/auth/AuthButtons";
import AvatarButton from "@/components/avatar/AvatarButton";
import CourseSelector from "@/components/courses/CourseSelector";
import { topicRegistry } from "@/data/topics/registry";
import { readProgress } from "@/lib/progress";
import { useHomeHref } from "@/hooks/useHomeHref";
import Achievements from "@/components/revision/Achievements";
import { LineIcon } from "@/components/revision/AchievementBadge";
import ExamCalendar from "@/components/revision/ExamCalendar";
import StreakCard from "@/components/revision/StreakCard";
import { useActivity } from "@/lib/activity";
import { SUBJECT_NAMES, addCourse, courseLabel, removeCourse, useCourses, type Course } from "@/lib/courses";
import { subtopicsFor, useQuestionBank } from "@/lib/questionBank";
import type { Subject } from "@/types/questions";

/** A card is "secure" once the spaced-repetition schedule has pushed it a week or more ahead. */
const SECURE_INTERVAL_DAYS = 7;

const ALL_SUBJECTS: Subject[] = ["biology", "chemistry", "physics"];

const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

function Bar({ value, tone = "bg-orange", thin = false }: { value: number; tone?: string; thin?: boolean }) {
  return (
    <div className={`${thin ? "h-2" : "h-3"} overflow-hidden rounded-full border-2 border-ink bg-cream-soft`} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full ${tone} transition-all`} style={{ width: `${value}%` }} />
    </div>
  );
}

/** Colours and icon for each science, matching the landing page (biology moss, chemistry teal, physics orange). */
const SUBJECT_STYLE: Record<Subject, { fill: string; bar: string; soft: string; text: string; icon: string }> = {
  biology: { fill: "var(--color-moss)", bar: "bg-moss", soft: "bg-moss-soft", text: "text-moss-dark", icon: "biologist" },
  chemistry: { fill: "var(--color-teal)", bar: "bg-teal", soft: "bg-teal-soft", text: "text-teal-dark", icon: "chemist" },
  physics: { fill: "var(--color-orange)", bar: "bg-orange", soft: "bg-orange-soft", text: "text-orange-dark", icon: "physicist" },
};

function Ring({ value, colour, size = 84, children }: { value: number; colour: string; size?: number; children?: React.ReactNode }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 84 84" width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx="42" cy="42" r={r} fill="var(--color-card)" stroke="var(--color-ink)" strokeWidth="12" />
        <circle cx="42" cy="42" r={r} fill="none" stroke="var(--color-cream-soft)" strokeWidth="8" />
        <circle cx="42" cy="42" r={r} fill="none" stroke={colour} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(value / 100) * c} ${c}`} className="transition-all" />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

export default function Dashboard() {
  const [ready, setReady] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<Omit<Course, "id"> | null>(null);
  const homeHref = useHomeHref();
  const bank = useQuestionBank();
  const { courses, ready: coursesReady } = useCourses();
  const activity = useActivity();

  useEffect(() => setReady(true), []);
  useEffect(() => {
    const refresh = () => setDataVersion((value) => value + 1);
    window.addEventListener("brainsoma:learning-updated", refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.removeEventListener("brainsoma:learning-updated", refresh);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);

  const courseSubjects = useMemo(
    () => (courses.length ? ALL_SUBJECTS.filter((subject) => courses.some((course) => course.subject === subject)) : ALL_SUBJECTS),
    [courses],
  );

  const data = useMemo(() => {
    if (!ready || !bank.questions) return null;
    const now = Date.now();
    const bankQuestions = bank.questions;
    const topics = topicRegistry.map((topic) => {
      const p = readProgress(topic);
      const questions = bankQuestions.filter((q) => q.subject === topic.subject && q.topicSlug === topic.id);
      const valid = new Set(questions.map((q) => q.id));
      const secureOf = (ids: Set<string>) =>
        questions.filter((q) => ids.has(q.id) && (p.reviews[q.id]?.intervalDays ?? 0) >= SECURE_INTERVAL_DAYS).length;
      const completed = [...p.completed].filter((id) => valid.has(id)).length;
      const bookmarks = [...p.bookmarks].filter((id) => valid.has(id)).length;
      const due = Object.entries(p.reviews).filter(([id, r]) => valid.has(id) && new Date(r.dueAt).getTime() <= now).length;
      const secure = secureOf(valid);
      const subtopics = subtopicsFor(questions).map((subtopic) => {
        const ids = new Set(questions.filter((q) => q.subtopic === subtopic.title).map((q) => q.id));
        const done = [...ids].filter((id) => p.completed.has(id)).length;
        return { title: subtopic.title, total: ids.size, completed: done, mastery: pct(secureOf(ids), ids.size), percent: pct(done, ids.size) };
      });
      return {
        topic,
        completed,
        bookmarks,
        secure,
        masteryPercent: pct(secure, questions.length),
        due,
        total: questions.length,
        percent: pct(completed, questions.length),
        subtopics,
      };
    });
    const subjects = ALL_SUBJECTS.map((subject) => {
      const rows = topics.filter((x) => x.topic.subject === subject);
      const total = rows.reduce((n, x) => n + x.total, 0);
      const secure = rows.reduce((n, x) => n + x.secure, 0);
      const completed = rows.reduce((n, x) => n + x.completed, 0);
      return { subject, rows, total, completed, mastery: pct(secure, total), percent: pct(completed, total) };
    });
    return {
      topics,
      subjects,
      completed: topics.reduce((n, x) => n + x.completed, 0),
      total: topics.reduce((n, x) => n + x.total, 0),
      bookmarks: topics.reduce((n, x) => n + x.bookmarks, 0),
    };
  }, [ready, dataVersion, bank.questions]);

  const view = useMemo(() => {
    if (!data) return null;
    const subjects = data.subjects.filter((s) => courseSubjects.includes(s.subject as Subject));
    const topics = data.topics.filter((t) => courseSubjects.includes(t.topic.subject) && t.total > 0);
    const total = subjects.reduce((n, s) => n + s.total, 0);
    const secure = topics.reduce((n, t) => n + t.secure, 0);
    // Recommended: the three topics with the most due questions, weakest mastery breaking ties.
    const recommended = [...topics]
      .sort((a, b) => b.due - a.due || a.masteryPercent - b.masteryPercent || a.percent - b.percent)
      .slice(0, 3);
    return { subjects, topics, mastery: pct(secure, total), recommended };
  }, [data, courseSubjects]);

  if (bank.error) return <main className="p-10 font-display">Your learning could not be loaded ({bank.error}). Please refresh to try again.</main>;
  if (!data || !view) return <main className="p-10 font-display">Loading your learning…</main>;

  const subjectRow = (subject: Subject) => data.subjects.find((s) => s.subject === subject);
  const dueToday = view.topics.reduce((n, t) => n + t.due, 0);
  const answered = view.subjects.reduce((n, s) => n + s.completed, 0);
  const totalQuestions = view.subjects.reduce((n, s) => n + s.total, 0);
  const overall = pct(answered, totalQuestions);

  const stats: { label: string; value: string; tone: string }[] = [
    { label: "Due today", value: String(dueToday), tone: "bg-orange text-white" },
    { label: "Day streak", value: String(activity.streak), tone: "bg-yellow text-ink" },
    { label: "Answered", value: String(answered), tone: "bg-teal text-white" },
    { label: "Overall", value: `${overall}%`, tone: "bg-moss text-white" },
  ];

  return (
    <main className="min-h-screen bg-cream text-ink">
      <header className="border-b-2 border-ink bg-cream/95">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5">
          <Link href={homeHref} className="font-display text-lg font-bold">
            Brain<span className="text-orange">Soma</span>
          </Link>
          <nav className="flex flex-wrap items-center gap-5 text-sm font-bold text-ink-soft">
            <Link href="/courses" className="hover:text-orange-dark">Courses</Link>
            <Link href="/practice" className="text-orange-dark">Revision centre</Link>
            <AuthButtons showDashboard={false} />
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:py-10">
        {/* Hero: greeting, the one thing to do next, and headline numbers. */}
        <section className="sm-panel relative overflow-hidden p-6 sm:p-8" style={{ background: "var(--color-yellow-soft)" }}>
          <div aria-hidden="true" className="pointer-events-none absolute hidden sm:block -right-16 -top-16 h-56 w-56 rounded-full border-2 border-ink/10 bg-yellow/40" />
          <div aria-hidden="true" className="pointer-events-none absolute hidden sm:block -bottom-20 right-40 h-40 w-40 rounded-full border-2 border-ink/10 bg-orange-soft/70" />
          <div className="relative grid items-center gap-8 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <div className="flex items-center gap-4 sm:gap-5">
                <AvatarButton className="h-20 w-20 sm:h-24 sm:w-24" showEdit />
                <div className="min-w-0">
                  <p className="text-sm font-bold uppercase tracking-widest text-orange-dark">{greeting()}</p>
                  <h1 className="mt-1 font-display text-4xl font-bold sm:text-5xl">Dashboard</h1>
                </div>
              </div>
              <p className="mt-4 max-w-md text-base text-ink-soft">
                {dueToday > 0
                  ? <>You have <strong className="text-ink">{dueToday} question{dueToday === 1 ? "" : "s"}</strong> ready to review today.</>
                  : <>You&apos;re all caught up. Start something new to keep the momentum going.</>}
                {activity.streak > 0 && <> Keep your <strong className="text-ink">{activity.streak}-day streak</strong> alive.</>}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href={dueToday > 0 ? "/practice?mode=due" : "/practice"} className="sm-btn bg-orange px-6 py-3 text-white">
                  {dueToday > 0 ? "Continue revising →" : "Start practising →"}
                </Link>
                <Link href="/courses" className="sm-btn bg-card px-6 py-3 text-ink">Browse topics</Link>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {stats.map((stat) => (
                <div key={stat.label} className="sm-panel-sm flex items-center gap-3 bg-card p-4">
                  <span className={`flex h-11 min-w-11 items-center justify-center rounded-xl border-2 border-ink px-2 font-display text-lg font-bold ${stat.tone}`}>{stat.value}</span>
                  <span className="text-sm font-bold leading-tight text-ink-soft">{stat.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Next steps and today's goal side by side. */}
        <section className="mt-8 grid gap-6 lg:grid-cols-5">
          <article className="sm-panel min-w-0 p-6 lg:col-span-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold">Recommended next</h2>
                <p className="mt-1 text-sm text-ink-soft">Topics with the most questions due and the weakest memory.</p>
              </div>
              <Link href="/practice?mode=due" className="text-sm font-bold text-orange-dark hover:underline">Review all due →</Link>
            </div>
            <ol className="mt-5 space-y-3">
              {view.recommended.map((t) => {
                const style = SUBJECT_STYLE[t.topic.subject];
                return (
                  <li key={t.topic.id}>
                    <Link href={t.topic.route} className="group flex items-center gap-4 rounded-xl border-2 border-ink bg-card p-3 shadow-[3px_3px_0_0_var(--color-ink)] transition hover:-translate-y-0.5 hover:shadow-[4px_5px_0_0_var(--color-ink)]">
                      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink ${style.soft} ${style.text}`}>
                        <LineIcon id={style.icon} className="h-6 w-6" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-display font-semibold">{t.topic.title}</span>
                        <span className="mt-0.5 flex items-center gap-2 whitespace-nowrap text-xs font-semibold text-ink-soft">
                          <span className="capitalize">{t.topic.subject}</span>
                          <span aria-hidden="true">·</span>
                          <span>{t.percent}% done</span>
                        </span>
                      </span>
                      {t.due > 0 && (
                        <span className="shrink-0 rounded-full border-2 border-ink bg-orange px-2.5 py-0.5 text-xs font-bold text-white">{t.due} due</span>
                      )}
                      <span aria-hidden="true" className="hidden font-bold text-ink-soft transition sm:inline group-hover:translate-x-0.5">→</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </article>
          <div className="min-w-0 lg:col-span-2"><StreakCard className="h-full" /></div>
        </section>

        <section className="mt-10" aria-labelledby="my-courses">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="my-courses" className="font-display text-2xl font-bold">My courses</h2>
            <button type="button" aria-expanded={adding} onClick={() => setAdding((value) => !value)} className="sm-btn bg-card px-5 py-2.5 text-sm text-ink">
              {adding ? "Close" : "+ Add course"}
            </button>
          </div>

          {adding && (
            <div className="sm-panel mt-4 p-5">
              <p className="mb-3 text-sm font-semibold text-ink-soft">Choose qualification, subject, exam board and tier to add a course.</p>
              <CourseSelector variant="dropdown" onSelect={setDraft} />
              <button
                type="button"
                disabled={!draft}
                onClick={() => { if (draft) { addCourse(draft); setDraft(null); setAdding(false); } }}
                className="sm-btn mt-4 bg-orange px-5 py-2.5 text-sm text-white disabled:opacity-40"
              >
                Add to dashboard
              </button>
              <Link href="/courses" className="ml-4 text-sm font-bold text-orange-dark">Browse the full course page →</Link>
            </div>
          )}

          {coursesReady && courses.length === 0 && !adding && (
            <div className="mt-4 rounded-2xl border-2 border-dashed border-ink/40 bg-cream-soft p-6">
              <p className="font-display text-lg font-semibold">You haven&apos;t added a course yet.</p>
              <p className="mt-1 text-sm text-ink-soft">Add one to see it here, e.g. Physics · GCSE - AQA - Triple - Higher. Until then your progress shows all three sciences.</p>
            </div>
          )}

          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => {
              const row = subjectRow(course.subject);
              const style = SUBJECT_STYLE[course.subject];
              return (
                <article key={course.id} className="sm-panel overflow-hidden">
                  <div className={`flex items-center justify-between gap-2 border-b-2 border-ink px-5 py-3 ${style.soft}`}>
                    <span className={`flex items-center gap-2 font-display text-lg font-bold ${style.text}`}>
                      <LineIcon id={style.icon} className="h-5 w-5" />
                      <span className="text-ink">{SUBJECT_NAMES[course.subject]}</span>
                    </span>
                    <button type="button" onClick={() => removeCourse(course.id)} aria-label={`Remove ${SUBJECT_NAMES[course.subject]} ${courseLabel(course)}`} className="flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold text-ink-soft hover:bg-card hover:text-orange-dark">✕</button>
                  </div>
                  <div className="flex items-center gap-5 p-5">
                    <Ring value={row?.percent ?? 0} colour={style.fill}>
                      <span className="font-display text-lg font-bold">{row?.percent ?? 0}%</span>
                    </Ring>
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-wider text-ink-soft">{courseLabel(course)}</p>
                      <p className="mt-1 text-sm font-semibold">{row?.completed ?? 0} of {row?.total ?? 0} questions</p>
                      <Link href={`/${course.subject}`} className="sm-btn mt-3 bg-ink px-4 py-2 text-sm text-cream">Open topics</Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="sm-panel mt-10 p-6">
          <h2 className="font-display text-xl font-bold">Progress by topic</h2>
          <p className="mt-1 text-sm text-ink-soft">Open a subject to see each topic, then each topic to see its subtopics.</p>
          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            {view.subjects.map((s) => {
              const style = SUBJECT_STYLE[s.subject as Subject];
              return (
                <details key={s.subject} className="group/subject self-start rounded-xl border-2 border-ink bg-card" open={view.subjects.length === 1}>
                  <summary className={`cursor-pointer list-none rounded-[10px] p-4 [&::-webkit-details-marker]:hidden ${style.soft}`}>
                    <div className="flex items-center gap-3">
                      <Ring value={s.percent} colour={style.fill} size={56}>
                        <span className={style.text}><LineIcon id={style.icon} className="h-5 w-5" /></span>
                      </Ring>
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-lg font-bold">{SUBJECT_NAMES[s.subject as Subject]}</p>
                        <p className="text-xs font-semibold text-ink-soft">{s.percent}% complete · {s.completed}/{s.total}</p>
                      </div>
                      <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-ink bg-card text-sm font-bold transition-transform group-open/subject:rotate-180">⌄</span>
                    </div>
                  </summary>
                  <div className="space-y-2 border-t-2 border-ink p-3">
                    {s.rows.filter((t) => t.total > 0).map((t) => (
                      <details key={t.topic.id} className="rounded-lg border-2 border-ink/20 bg-cream-soft/60 p-2.5">
                        <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                          <div className="flex justify-between gap-2 text-sm font-bold">
                            <span>{t.topic.title}</span>
                            <span className="shrink-0 text-ink-soft">{t.percent}%</span>
                          </div>
                          <div className="mt-1.5"><Bar value={t.percent} tone={style.bar} thin /></div>
                        </summary>
                        <ul className="mt-3 space-y-2 pl-2">
                          {t.subtopics.map((sub) => (
                            <li key={sub.title} className="text-xs">
                              <div className="flex justify-between gap-2 font-semibold">
                                <span>{sub.title}</span>
                                <span className="shrink-0 text-ink-soft">{sub.completed}/{sub.total}</span>
                              </div>
                              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/10"><div className={`h-full rounded-full ${style.bar}`} style={{ width: `${sub.percent}%` }} /></div>
                            </li>
                          ))}
                        </ul>
                      </details>
                    ))}
                  </div>
                </details>
              );
            })}
          </div>
        </section>

        <section className="mt-8">
          <Achievements
            completed={answered}
            total={totalQuestions}
            bookmarks={data.bookmarks}
            subjects={view.subjects}
            topics={view.topics}
            courses={courses.length}
            streak={activity.streak}
            bestStreak={activity.best}
            goalDays={activity.goalDays}
          />
        </section>

        <section className="mt-8">
          <ExamCalendar />
        </section>
      </div>
    </main>
  );
}
