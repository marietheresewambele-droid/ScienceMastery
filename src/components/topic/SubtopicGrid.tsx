"use client";

import Link from "next/link";
import { Bar, pct } from "@/components/shared/Progress";
import { SUBJECT_STYLE } from "@/lib/subjectStyle";
import type { MasteryQuestion, SubtopicSummary, TopicDefinition } from "@/types/questions";

interface SubtopicGridProps {
  topic: TopicDefinition;
  subtopics: SubtopicSummary[];
  questions: MasteryQuestion[];
  completed: Set<string>;
}

export default function SubtopicGrid({ topic, subtopics, questions, completed }: SubtopicGridProps) {
  const style = SUBJECT_STYLE[topic.subject];
  // Some stored subtopic orders clash (e.g. 7.1 and 7.7), so list them by the number in their title.
  const ordered = [...subtopics].sort((left, right) => left.title.localeCompare(right.title, "en", { numeric: true }));
  return (
    <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {ordered.map((subtopic) => {
        // Titles start with their specification number, e.g. "7.1 Ecosystems & Competition".
        const [, number, name] = subtopic.title.match(/^(\d+(?:\.\d+)+)\s+(.+)$/) ?? [null, "", subtopic.title];
        const done = questions.filter((question) => question.subtopic === subtopic.title && completed.has(question.id)).length;
        const finished = done === subtopic.questionCount;
        const query = `board=${topic.boardId}&subject=${topic.subject}&topic=${topic.id}&subtopic=${encodeURIComponent(subtopic.title)}`;
        return (
          <article key={subtopic.id} className="sm-panel-sm flex flex-col p-5">
            <div className="flex flex-1 items-start gap-3">
              {number && <span className={`shrink-0 rounded-lg border-2 border-ink px-2 py-0.5 font-display text-sm font-bold ${style.soft} ${style.text}`}>{number}</span>}
              <h3 className="min-w-0 flex-1 font-display text-lg font-semibold leading-snug">{name}</h3>
              {finished && (
                <span role="img" aria-label="Completed" className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-ink text-white ${style.bar}`}>
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>
                </span>
              )}
            </div>
            <div className="mt-4 flex items-center gap-3">
              <div className="flex-1"><Bar value={pct(done, subtopic.questionCount)} tone={style.bar} label={`${subtopic.title} progress`} /></div>
              <span className="text-xs font-bold text-ink-soft">{done}/{subtopic.questionCount}</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Link href={`/practice?mode=flashcards&${query}`} aria-label={`Practise ${subtopic.title}`} className={`sm-btn px-4 py-2 text-sm text-ink ${style.bar}`}>Practice</Link>
              <Link href={`/practice?mode=exam&${query}`} aria-label={`Exam mode for ${subtopic.title}`} className="sm-btn bg-card px-4 py-2 text-sm text-ink">Exam</Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}
