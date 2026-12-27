import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import type { BoardWorkbook } from "@/lib/boardWorkbook";
import { SUBJECT_CODES, orderSubtopics } from "@/lib/brainsomaWorkbook";
import { DEFAULT_BOARD } from "@/lib/boardTopics";
import type { Subject } from "@/types/questions";

const PAGE = 1000;
const CHUNK = 200;

/** The board named in ?board=, or AQA. */
export const boardParam = (params: URLSearchParams) => params.get("board")?.trim() || DEFAULT_BOARD;

/** Supabase returns at most 1,000 rows at a time, so longer lists are read page by page. */
export async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw error;
    const batch = (data ?? []) as T[];
    rows.push(...batch);
    if (batch.length < PAGE) return rows;
  }
}

/** Logs a failed admin request and explains the one cause an admin can fix: the migration has not been run. */
export function adminFailure(error: unknown, message: string) {
  console.error(message, error);
  const code = (error as { code?: string } | null)?.code ?? "";
  if (["PGRST205", "PGRST204", "42P01", "42703"].includes(code)) {
    return NextResponse.json({ error: "The database is missing the exam boards update. Run supabase/migrations/20261228100000_exam_boards.sql in the Supabase SQL editor, then reload." }, { status: 503 });
  }
  return NextResponse.json({ error: message }, { status: 500 });
}

export const boardTopicId = (code: string | null, subject: Subject, number: number) =>
  `${code ? `${code}-` : ""}${SUBJECT_CODES[subject]}-T${String(number).padStart(2, "0")}`;

export const slugify = (name: string) => name.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

interface Board { id: string; code: string | null }
type SavedTopic = { id: string; subject_id: Subject; number: number; slug: string };

/** What an import would do, and everything that stops it. Reads only. */
export async function checkBoardWorkbook(admin: SupabaseClient, board: Board, workbook: BoardWorkbook) {
  const errors = [...workbook.errors];
  if (board.id === DEFAULT_BOARD && workbook.topics.length) errors.push("AQA's topics are part of the site and can't be changed here. Remove the Topics sheet and upload again.");
  const { data: topics, error } = await admin.from("topics").select("id,subject_id,number,slug").eq("board_id", board.id);
  if (error) throw error;
  const saved = (topics ?? []) as SavedTopic[];
  const known = new Set([...saved.map((topic) => `${topic.subject_id}:${topic.number}`), ...workbook.topics.map((topic) => `${topic.subject}:${topic.number}`)]);
  for (const item of workbook.placements) {
    if (!known.has(`${item.subject}:${item.topicNumber}`)) errors.push(`Questions row ${item.row}: ${item.subject} has no topic ${item.topicNumber} on this board.`);
  }
  const ids = workbook.placements.map((item) => item.questionId);
  const existing = new Set<string>();
  const placed = new Map<string, boolean>();
  for (let start = 0; start < ids.length; start += CHUNK) {
    const chunk = ids.slice(start, start + CHUNK);
    const [questions, placements] = await Promise.all([
      admin.from("question_catalog").select("id").in("id", chunk),
      admin.from("question_placements").select("question_id,active").eq("board_id", board.id).in("question_id", chunk),
    ]);
    if (questions.error || placements.error) throw questions.error || placements.error;
    for (const row of questions.data ?? []) existing.add(row.id);
    for (const row of placements.data ?? []) placed.set(row.question_id, row.active);
  }
  for (const item of workbook.placements) {
    if (!existing.has(item.questionId)) errors.push(`Questions row ${item.row}: ${item.questionId} is not in the question bank.`);
  }
  return {
    errors,
    saved,
    placed,
    summary: {
      topics: workbook.topics.length,
      newTopics: workbook.topics.filter((topic) => !saved.some((item) => item.subject_id === topic.subject && item.number === topic.number)).length,
      subtopics: workbook.topics.reduce((total, topic) => total + topic.subtopics.length, 0),
      questions: workbook.placements.length,
      newPlacements: workbook.placements.filter((item) => !placed.has(item.questionId)).length,
    },
  };
}

/** Saves the topics, subtopics and placements. Questions already on the board stay published or draft as they were. */
export async function saveBoardWorkbook(admin: SupabaseClient, board: Board, workbook: BoardWorkbook, check: Awaited<ReturnType<typeof checkBoardWorkbook>>, publishNew: boolean) {
  const idFor = (subject: Subject, number: number) =>
    check.saved.find((topic) => topic.subject_id === subject && topic.number === number)?.id ?? boardTopicId(board.code, subject, number);
  if (workbook.topics.length) {
    const { error } = await admin.from("topics").upsert(workbook.topics.map((topic) => ({
      id: idFor(topic.subject, topic.number),
      board_id: board.id,
      subject_id: topic.subject,
      number: topic.number,
      name: topic.name,
      // A topic keeps its web address when it is renamed.
      slug: check.saved.find((item) => item.subject_id === topic.subject && item.number === topic.number)?.slug ?? slugify(topic.name),
      description: topic.description,
      separate_only: topic.separateOnly,
      sort_order: topic.number,
    })), { onConflict: "id" });
    if (error) throw error;
  }

  const names = new Map<string, string[]>();
  const add = (topicId: string, name: string) => names.set(topicId, [...(names.get(topicId) ?? []), name]);
  for (const topic of workbook.topics) for (const name of topic.subtopics) add(idFor(topic.subject, topic.number), name);
  for (const item of workbook.placements) add(idFor(item.subject, item.topicNumber), item.subtopic);
  const topicIds = [...names.keys()];
  const { data: current, error: currentError } = await admin.from("subtopics").select("id,topic_id,name").in("topic_id", topicIds);
  if (currentError) throw currentError;
  const subtopicId = new Map((current ?? []).map((row) => [`${row.topic_id}|${row.name}`, row.id as string]));
  const missing = topicIds.flatMap((topicId) => {
    const saved = (current ?? []).filter((row) => row.topic_id === topicId).map((row) => row.name as string);
    const fresh = [...new Set(names.get(topicId)!)].filter((name) => !saved.includes(name));
    const order = orderSubtopics([...saved, ...fresh]);
    return fresh.map((name) => ({ topic_id: topicId, name, sort_order: order.indexOf(name) + 1 }));
  });
  if (missing.length) {
    const { data, error } = await admin.from("subtopics").insert(missing).select("id,topic_id,name");
    if (error) throw error;
    for (const row of data ?? []) subtopicId.set(`${row.topic_id}|${row.name}`, row.id);
  }

  const rows = workbook.placements.map((item, index) => ({
    question_id: item.questionId,
    board_id: board.id,
    subtopic_id: subtopicId.get(`${idFor(item.subject, item.topicNumber)}|${item.subtopic}`),
    qualification: item.qualification,
    tier: item.tier,
    specification_reference: item.specificationReference || null,
    sort_order: index,
    active: check.placed.get(item.questionId) ?? publishNew,
  }));
  for (let start = 0; start < rows.length; start += CHUNK) {
    const { error } = await admin.from("question_placements").upsert(rows.slice(start, start + CHUNK), { onConflict: "question_id,board_id" });
    if (error) throw error;
  }
}
