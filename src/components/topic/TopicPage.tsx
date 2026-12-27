"use client";

import { useMemo } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import Hero from "@/components/shared/Hero";
import { Ring, pct } from "@/components/shared/Progress";
import SiteHeader from "@/components/shared/SiteHeader";
import SubtopicGrid from "@/components/topic/SubtopicGrid";
import { useCompleted } from "@/hooks/useCompleted";
import { useBoards } from "@/lib/boards";
import { DEFAULT_BOARD, boardPath, topicKey, topicKeyOf } from "@/lib/boardTopics";
import { SUBJECT_NAMES, boardName } from "@/lib/courses";
import { subtopicsFor, useQuestionBank } from "@/lib/questionBank";
import { SUBJECT_STYLE } from "@/lib/subjectStyle";
import type { Subject, TopicDefinition } from "@/types/questions";

interface TopicPageProps {
  subject: Subject;
  slug: string;
  board?: string;
}

/** One topic on one exam board. Without a board it is AQA. */
export function TopicPage({ subject, slug, board = DEFAULT_BOARD }: TopicPageProps) {
  const { boards, topics, ready } = useBoards();
  const key = topicKey(board, subject, slug);
  const topic = topics.find((item) => item.key === key);
  if (!topic) {
    if (ready) notFound();
    return <main className="min-h-screen bg-cream p-10 font-display text-ink">Loading…</main>;
  }
  return <TopicView topic={topic} boardLabel={boards.length > 1 ? boardName(board, boards) : ""} />;
}

function TopicView({ topic, boardLabel }: { topic: TopicDefinition; boardLabel: string }) {
  const { subject, boardId } = topic;
  const bank = useQuestionBank({ board: boardId });
  const completed = useCompleted();
  const questions = useMemo(
    () => (bank.questions ?? []).filter((question) => topicKeyOf(question) === topic.key),
    [bank.questions, topic.key],
  );
  const subtopics = useMemo(() => subtopicsFor(questions), [questions]);
  const done = questions.filter((question) => completed.has(question.id)).length;
  const progress = pct(done, questions.length);
  const style = SUBJECT_STYLE[subject];
  const query = `board=${boardId}&subject=${subject}&topic=${topic.id}`;

  return (
    <main className="min-h-screen bg-cream text-ink">
      <SiteHeader active="courses" />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:py-10">
        <nav aria-label="Breadcrumb" className="mb-5">
          <ol className="flex flex-wrap items-center gap-2 text-sm font-bold text-ink-soft">
            <li><Link href="/courses" className="hover:text-orange-dark">Courses</Link></li>
            <li aria-hidden="true" className="text-ink-soft">/</li>
            <li><Link href={boardPath(boardId, `/${subject}`)} className="hover:text-orange-dark">{SUBJECT_NAMES[subject]}</Link></li>
            <li aria-hidden="true" className="text-ink-soft">/</li>
            <li aria-current="page" className="text-ink">{topic.title}</li>
          </ol>
        </nav>

        <Hero
          background={style.softFill}
          accent={style.fill}
          aside={
            <div className="sm-panel-sm flex shrink-0 items-center gap-4 p-4 pr-6">
              <Ring value={progress} colour={style.fill}><span className="font-display text-lg font-bold">{progress}%</span></Ring>
              <div>
                <p className="font-display text-lg font-semibold">Your progress</p>
                <p className="text-sm font-semibold text-ink-soft">{bank.questions ? `${done} of ${questions.length} questions` : bank.error ? "Unavailable" : "Loading…"}</p>
              </div>
            </div>
          }
        >
          <p className={`text-sm font-bold uppercase tracking-widest ${style.text}`}>{boardLabel && `${boardLabel} · `}{SUBJECT_NAMES[subject]} · {topic.topicNumber}</p>
          <h1 className="mt-1 font-display text-3xl font-bold leading-tight sm:text-5xl">{topic.title}</h1>
          <p className="mt-4 max-w-xl text-base text-ink-soft">{topic.description}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href={`/practice?mode=flashcards&${query}`} className="sm-btn bg-orange px-6 py-3 text-ink">Practise whole topic →</Link>
            <Link href={`/practice?mode=exam&${query}`} className="sm-btn bg-card px-6 py-3 text-ink">Exam mode</Link>
            <Link href={`/practice?mode=bookmarks&${query}`} className="px-2 py-2 text-sm font-bold text-ink-soft hover:text-ink hover:underline">Bookmarked cards</Link>
          </div>
        </Hero>

        <section className="mt-10" aria-labelledby="subtopics-heading">
          <h2 id="subtopics-heading" className="font-display text-2xl font-bold">Subtopics</h2>
          {bank.error && (
            <p role="alert" className="mt-4 rounded-xl border-2 border-ink bg-orange-soft p-4 text-sm font-semibold text-orange-dark">
              The questions for this topic could not be loaded ({bank.error}). Please refresh to try again.
            </p>
          )}
          {!bank.questions && !bank.error && <p className="mt-4 text-sm font-semibold text-ink-soft">Loading questions…</p>}
          {bank.questions && !questions.length && (
            <p className="mt-4 rounded-2xl border-2 border-dashed border-ink/40 bg-cream-soft p-6 text-sm font-semibold text-ink-soft">
              No questions have been published for this topic yet.
            </p>
          )}
          <SubtopicGrid topic={topic} subtopics={subtopics} questions={questions} completed={completed} />
        </section>
      </div>
    </main>
  );
}

export default TopicPage;
