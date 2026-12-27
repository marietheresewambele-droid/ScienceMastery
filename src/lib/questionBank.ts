"use client";

import { useEffect, useMemo, useState } from "react";
import { DEFAULT_BOARD } from "@/lib/boardTopics";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { useCourses, type Course, type CoursePathway, type CourseTier } from "@/lib/courses";
import type { MasteryQuestion, Qualification, Subject, SubtopicSummary, WorkbookTier } from "@/types/questions";

/** One row of the public.board_question_bank view: a question as placed on one exam board (subjects -> topics -> subtopics -> questions). */
type QuestionBankRow = {
  id: string;
  /** Missing on the AQA-only question_bank view. */
  board_id?: string;
  legacy_id: string | null;
  subject: Subject;
  topic_number: number;
  topic: string;
  topic_slug: string;
  subtopic: string;
  subtopic_order: number;
  specification_reference: string | null;
  question: string;
  model_answer: string;
  marks: number;
  assessment_objective: "AO1" | "AO2" | "AO3";
  qualification: Qualification;
  tier: WorkbookTier;
  grade: string | null;
  question_type: string | null;
  key_terms: string[] | null;
  sort_order: number;
};

const COLUMNS = "id,legacy_id,subject,topic_number,topic,topic_slug,subtopic,subtopic_order,specification_reference,question,model_answer,marks,assessment_objective,qualification,tier,grade,question_type,key_terms,sort_order";
const PAGE_SIZE = 1000;

const TIERS: Record<WorkbookTier, NonNullable<MasteryQuestion["tier"]>> = {
  "Foundation and Higher": "Both",
  "Foundation only": "Foundation",
  "Higher only": "Higher",
};

/** "Physics Equations Sheet" is AQA's name for its sheet, so the sentence is left out when another board reuses the question. */
export const questionForBoard = (question: string, boardId: string) =>
  boardId === DEFAULT_BOARD ? question : question.replace(/^Use the Physics Equations Sheet\.[ \t]*\n?/gm, "");

function toQuestion(row: QuestionBankRow): MasteryQuestion {
  const boardId = row.board_id ?? DEFAULT_BOARD;
  return {
    id: row.id,
    boardId,
    legacyId: row.legacy_id || undefined,
    subject: row.subject,
    topicSlug: row.topic_slug,
    topic: row.topic,
    topicNumber: row.topic_number,
    subtopic: row.subtopic,
    subtopicOrder: row.subtopic_order,
    sortOrder: row.sort_order,
    question: questionForBoard(row.question, boardId),
    questionType: row.question_type || undefined,
    commandWord: row.question_type || undefined,
    marks: row.marks,
    assessmentObjective: row.assessment_objective,
    specificationReference: row.specification_reference || undefined,
    modelAnswer: row.model_answer,
    markingPoints: row.model_answer.split(/\n+/).map((point) => point.trim()).filter(Boolean),
    tier: TIERS[row.tier],
    qualification: row.qualification,
    gradeDemand: row.grade || undefined,
    keyTerms: row.key_terms?.length ? row.key_terms : undefined,
  };
}

const aoRank = (ao: string) => (ao.includes("AO1") ? 1 : ao.includes("AO2") ? 2 : 3);

/**
 * Study order: topic, then numbered subtopic (1.1, 1.2, ...), then AO1 -> AO2 -> AO3 within each
 * subtopic so recall comes before analysis, then the workbook row order.
 */
export function compareQuestions(left: MasteryQuestion, right: MasteryQuestion) {
  return (left.topicNumber ?? 0) - (right.topicNumber ?? 0)
    || (left.subtopicOrder ?? 0) - (right.subtopicOrder ?? 0)
    || aoRank(left.assessmentObjective) - aoRank(right.assessmentObjective)
    || (left.sortOrder ?? 0) - (right.sortOrder ?? 0)
    || left.id.localeCompare(right.id);
}

/** Subtopics that have at least one active question, in their database order. */
export function subtopicsFor(questions: MasteryQuestion[]): SubtopicSummary[] {
  const byTitle = new Map<string, SubtopicSummary>();
  for (const question of questions) {
    const existing = byTitle.get(question.subtopic);
    if (existing) existing.questionCount += 1;
    else byTitle.set(question.subtopic, { id: question.subtopic, title: question.subtopic, order: question.subtopicOrder ?? 0, questionCount: 1 });
  }
  return [...byTitle.values()].sort((left, right) => left.order - right.order || left.title.localeCompare(right.title));
}

async function fetchRows(view: "board_question_bank" | "question_bank", boardId: string): Promise<QuestionBankRow[]> {
  const client = getSupabaseBrowserClient();
  const rows: QuestionBankRow[] = [];
  // Without boards every row is AQA's and there is no board_id column to match on.
  const match = view === "question_bank" ? { active: true } : { active: true, board_id: boardId };
  const columns: string = view === "question_bank" ? COLUMNS : `board_id,${COLUMNS}`;
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await client.from(view).select(columns).match(match).order("id").range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    rows.push(...((data ?? []) as unknown as QuestionBankRow[]));
    if (!data || data.length < PAGE_SIZE) return rows;
  }
}

async function fetchQuestionBank(boardId: string): Promise<MasteryQuestion[]> {
  const rows = await fetchRows("board_question_bank", boardId).catch((error) => {
    // Before the exam boards migration has run there is only the AQA view.
    if (boardId === DEFAULT_BOARD) return fetchRows("question_bank", boardId);
    throw error;
  });
  return rows.map(toQuestion).sort(compareQuestions);
}

const cache = new Map<string, Promise<MasteryQuestion[]>>();

/** A board's published questions, loaded once per page session and shared by all components. */
export function loadQuestionBank(boardId: string = DEFAULT_BOARD): Promise<MasteryQuestion[]> {
  let loading = cache.get(boardId);
  if (!loading) {
    loading = fetchQuestionBank(boardId).catch((error) => {
      cache.delete(boardId); // let the next caller retry
      throw error;
    });
    cache.set(boardId, loading);
  }
  return loading;
}

/** Same rules as the admin matrix: Separate-only hides from Combined, Higher-only hides from Foundation. */
export function visibleForCourse(question: MasteryQuestion, pathway: CoursePathway, tier: CourseTier): boolean {
  if (question.qualification === "Separate Science only" && pathway === "combined") return false;
  if (question.tier === "Higher" && tier === "Foundation") return false;
  return true;
}

type SavedCourse = Pick<Course, "subject" | "pathway" | "tier" | "board">;

/**
 * Narrows a deck to the student's saved courses. A question shows when it is visible to at least one saved
 * course for its subject and exam board. A subject with no saved course is left whole, but only for one
 * board: `board` when a page is about that board, otherwise the board of the student's first course.
 */
export function filterForCourses(questions: MasteryQuestion[], courses: SavedCourse[], board?: string): MasteryQuestion[] {
  const fallback = board ?? courses[0]?.board ?? DEFAULT_BOARD;
  return questions.filter((question) => {
    const questionBoard = question.boardId ?? DEFAULT_BOARD;
    if (board && questionBoard !== board) return false;
    const mine = courses.filter((course) => course.subject === question.subject && (!board || course.board === board));
    if (!mine.length) return questionBoard === fallback;
    return mine.some((course) => course.board === questionBoard && visibleForCourse(question, course.pathway, course.tier));
  });
}

/** The boards whose questions are needed to serve these courses. */
export const boardsFor = (courses: SavedCourse[]) => (courses.length ? [...new Set(courses.map((course) => course.board))] : [DEFAULT_BOARD]);

/**
 * The published question bank. By default it is filtered to the student's saved courses, across every board
 * they use. Pass `board` for a page about one board, and `unfiltered` to get every question on it
 * (used to show counts for a course before it is saved).
 */
export function useQuestionBank({ unfiltered = false, board }: { unfiltered?: boolean; board?: string } = {}): { questions: MasteryQuestion[] | null; error: string } {
  const { courses, ready } = useCourses();
  const wanted = board ?? (ready ? boardsFor(courses).join(",") : "");
  const [state, setState] = useState<{ boards: string; questions: MasteryQuestion[] | null; error: string }>({ boards: "", questions: null, error: "" });
  useEffect(() => {
    if (!wanted) return;
    let cancelled = false;
    Promise.all(wanted.split(",").map(loadQuestionBank)).then(
      (banks) => { if (!cancelled) setState({ boards: wanted, questions: banks.flat(), error: "" }); },
      (error: unknown) => {
        if (!cancelled) setState({ boards: wanted, questions: null, error: error instanceof Error ? error.message : "The question bank could not be loaded." });
      },
    );
    return () => { cancelled = true; };
  }, [wanted]);
  const loaded = state.boards === wanted ? state.questions : null;
  const questions = useMemo(
    () => (loaded && (unfiltered || ready) ? (unfiltered ? loaded : filterForCourses(loaded, courses, board)) : null),
    [loaded, courses, ready, unfiltered, board],
  );
  return { questions, error: state.boards === wanted ? state.error : "" };
}
