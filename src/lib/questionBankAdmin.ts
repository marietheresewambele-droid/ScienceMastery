import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { summariseTopics, topicDatabaseId, type WorkbookQuestionRow } from "@/lib/brainsomaWorkbook";
import { COVERAGE_VALUES, LEGACY_TIER, TIER_VALUES } from "@/lib/courseVisibility";
import { QUESTION_ID } from "@/lib/questionId";

const CHUNK = 200;

export interface PublishSummary {
  questions: number;
  created: number;
  updated: number;
  activeNew: boolean;
  subtopics: number;
  topics: string[];
}

/** Topics the workbook needs that are not in the database yet, e.g. EDX-BIO-T03. */
export async function missingTopicIds(admin: SupabaseClient, rows: WorkbookQuestionRow[]): Promise<string[]> {
  const topicIds = summariseTopics(rows).map(topicDatabaseId);
  const { data, error } = await admin.from("topics").select("id").in("id", topicIds);
  if (error) throw error;
  return topicIds.filter((id) => !(data ?? []).some((topic) => topic.id === id));
}

/**
 * Writes validated workbook rows into question_catalog and places each one on the board its ID belongs to
 * (EDX-BIO-T03-Q001 goes on the board whose code is EDX; IDs without a code go on AQA).
 * Topics must exist; subtopics are created on demand. Questions already on that board keep their
 * published/draft state; new ones are published only when `activateNew` is set. Other boards are not touched.
 */
export async function publishWorkbookRows(admin: SupabaseClient, rows: WorkbookQuestionRow[], activateNew: boolean): Promise<PublishSummary> {
  const topicSummaries = summariseTopics(rows);
  const topicIds = topicSummaries.map(topicDatabaseId);
  const { data: topics, error: topicsError } = await admin.from("topics").select("id,board_id").in("id", topicIds);
  if (topicsError) throw topicsError;
  const boardOf = new Map((topics ?? []).map((topic) => [topic.id as string, topic.board_id as string]));
  const missingTopics = topicIds.filter((id) => !boardOf.has(id));
  if (missingTopics.length) throw new Error(`These topics are missing from public.topics: ${missingTopics.join(", ")}.`);

  const subtopicRows = topicSummaries.flatMap((topic) =>
    topic.subtopics.map((subtopic) => ({ topic_id: topicDatabaseId(topic), name: subtopic.name, sort_order: subtopic.order })),
  );
  const { data: savedSubtopics, error: subtopicError } = await admin
    .from("subtopics")
    .upsert(subtopicRows, { onConflict: "topic_id,name" })
    .select("id,topic_id,name");
  if (subtopicError) throw subtopicError;
  const subtopicId = new Map((savedSubtopics ?? []).map((subtopic) => [`${subtopic.topic_id}|${subtopic.name}`, subtopic.id as string]));

  const existing = new Map<string, { qualification: string; tier: string }>();
  const active = new Map<string, boolean>();
  for (let start = 0; start < rows.length; start += CHUNK) {
    const ids = rows.slice(start, start + CHUNK).map((row) => row.questionId);
    const [questions, placements] = await Promise.all([
      admin.from("question_catalog").select("id,qualification,tier").in("id", ids),
      admin.from("question_placements").select("question_id,board_id,active").in("question_id", ids),
    ]);
    if (questions.error || placements.error) throw questions.error || placements.error;
    for (const row of questions.data ?? []) existing.set(row.id, row);
    for (const row of placements.data ?? []) active.set(`${row.question_id}|${row.board_id}`, row.active);
  }

  const placementRows = rows.map((row) => {
    const topicId = topicDatabaseId(row);
    const subtopic = subtopicId.get(`${topicId}|${row.subtopic}`);
    if (!subtopic) throw new Error(`Subtopic was not saved: ${topicId} ${row.subtopic}`);
    const boardId = boardOf.get(topicId)!;
    return {
      question_id: row.questionId,
      board_id: boardId,
      subtopic_id: subtopic,
      qualification: row.qualification,
      tier: row.tier,
      specification_reference: row.specificationReference || null,
      sort_order: row.sortOrder,
      active: active.get(`${row.questionId}|${boardId}`) ?? activateNew,
    };
  });
  const catalogRows = rows.map((row) => {
    return {
      id: row.questionId,
      legacy_id: row.legacyId || null,
      question: row.question,
      model_answer: row.modelAnswer,
      marks: row.marks,
      assessment_objective: row.assessmentObjective,
      // These two repeat the AQA placement, which the placement rows below keep up to date.
      qualification: existing.get(row.questionId)?.qualification ?? row.qualification,
      tier: existing.get(row.questionId)?.tier ?? row.tier,
      grade: row.grade || null,
      question_type: row.questionType || null,
      key_terms: row.keyTerms,
      source_notes: row.sourceNotes || null,
    };
  });

  for (let start = 0; start < catalogRows.length; start += CHUNK) {
    const { error } = await admin.from("question_catalog").upsert(catalogRows.slice(start, start + CHUNK), { onConflict: "id" });
    if (error) throw error;
  }

  for (let start = 0; start < placementRows.length; start += CHUNK) {
    const { error } = await admin.from("question_placements").upsert(placementRows.slice(start, start + CHUNK), { onConflict: "question_id,board_id" });
    if (error) throw error;
  }

  const updated = catalogRows.filter((row) => existing.has(row.id)).length;
  return {
    questions: catalogRows.length,
    created: catalogRows.length - updated,
    updated,
    activeNew: activateNew,
    subtopics: subtopicRows.length,
    topics: topicIds,
  };
}

/** The question itself, which every exam board shares. */
export interface QuestionInput {
  id: string;
  question: string;
  modelAnswer: string;
  marks: number;
  assessmentObjective: string;
  grade: string;
  questionType: string;
  keyTerms: string[];
  legacyId: string;
  sourceNotes: string;
}

/** Where the question appears on one exam board. */
export interface PlacementInput {
  boardId: string;
  topicId: string;
  subtopic: string;
  qualification: string;
  tier: string;
  specificationReference: string;
  active: boolean;
}

const str = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const TIERS: readonly string[] = [...TIER_VALUES, LEGACY_TIER];

/** Checks the payload of the question editor: { question, placements }. */
export function parseQuestionInput(body: unknown): { input: QuestionInput; placements: PlacementInput[] } | { error: string } {
  const { question: raw, placements: rawPlacements } = (body ?? {}) as { question?: unknown; placements?: unknown };
  if (!raw || typeof raw !== "object") return { error: "Question data is required." };
  const value = raw as Record<string, unknown>;
  const input: QuestionInput = {
    id: str(value.id),
    question: str(value.question),
    modelAnswer: str(value.modelAnswer),
    marks: Number(value.marks),
    assessmentObjective: str(value.assessmentObjective),
    grade: str(value.grade),
    questionType: str(value.questionType),
    keyTerms: Array.isArray(value.keyTerms) ? [...new Set(value.keyTerms.map(str).filter(Boolean))] : [],
    legacyId: str(value.legacyId),
    sourceNotes: str(value.sourceNotes),
  };
  if (!QUESTION_ID.test(input.id)) return { error: "Choose a topic, so the question gets an ID." };
  for (const [label, field] of [["Question", input.question], ["Model answer", input.modelAnswer]] as const) {
    if (!field) return { error: `${label} is required.` };
  }
  if (!Number.isInteger(input.marks) || input.marks < 1 || input.marks > 6) return { error: "Marks must be a whole number from 1 to 6." };
  if (!["AO1", "AO2", "AO3"].includes(input.assessmentObjective)) return { error: "Assessment objective must be AO1, AO2 or AO3." };

  const placements = (Array.isArray(rawPlacements) ? rawPlacements : []).map((item: Record<string, unknown>): PlacementInput => ({
    boardId: str(item?.boardId),
    topicId: str(item?.topicId),
    subtopic: str(item?.subtopic).replace(/\s+/g, " "),
    qualification: str(item?.qualification),
    tier: str(item?.tier),
    specificationReference: str(item?.specificationReference),
    active: item?.active === true,
  }));
  if (!placements.length) return { error: "Put the question on at least one exam board." };
  if (new Set(placements.map((item) => item.boardId)).size !== placements.length) return { error: "A question can be on each exam board only once." };
  for (const item of placements) {
    if (!item.boardId || !item.topicId || !item.subtopic) return { error: "Choose a topic and subtopic for every exam board the question is on." };
    if (!(COVERAGE_VALUES as readonly string[]).includes(item.qualification)) return { error: "Choose which courses the question is in." };
    if (!TIERS.includes(item.tier)) return { error: "Choose a valid tier." };
  }
  return { input, placements };
}

/** Finds or creates the named subtopic in a topic (new subtopics go last). */
export async function resolveSubtopicId(admin: SupabaseClient, topicId: string, name: string): Promise<string> {
  const { data: found, error } = await admin.from("subtopics").select("id").eq("topic_id", topicId).eq("name", name).maybeSingle();
  if (error) throw error;
  if (found) return found.id;
  const { data: last, error: lastError } = await admin.from("subtopics").select("sort_order").eq("topic_id", topicId).order("sort_order", { ascending: false }).limit(1).maybeSingle();
  if (lastError) throw lastError;
  const { data: created, error: createError } = await admin
    .from("subtopics")
    .insert({ topic_id: topicId, name, sort_order: (last?.sort_order ?? 0) + 1 })
    .select("id")
    .single();
  if (createError) throw createError;
  return created.id;
}

export function catalogColumns(input: QuestionInput) {
  return {
    legacy_id: input.legacyId || null,
    question: input.question,
    model_answer: input.modelAnswer,
    marks: input.marks,
    assessment_objective: input.assessmentObjective,
    grade: input.grade || null,
    question_type: input.questionType || null,
    key_terms: input.keyTerms,
    source_notes: input.sourceNotes || null,
  };
}

/** Makes the question appear on exactly these boards. Returns a message when a topic is on the wrong board. */
export async function savePlacements(admin: SupabaseClient, questionId: string, placements: PlacementInput[]): Promise<string | null> {
  const { data: topics, error } = await admin.from("topics").select("id,board_id").in("id", placements.map((item) => item.topicId));
  if (error) throw error;
  const wrong = placements.find((item) => !(topics ?? []).some((topic) => topic.id === item.topicId && topic.board_id === item.boardId));
  if (wrong) return `Topic ${wrong.topicId} is not on that exam board.`;
  const { data: current, error: currentError } = await admin.from("question_placements").select("board_id,subtopic_id,sort_order").eq("question_id", questionId);
  if (currentError) throw currentError;

  const rows = [];
  for (const item of placements) {
    const subtopicId = await resolveSubtopicId(admin, item.topicId, item.subtopic);
    const existing = (current ?? []).find((row) => row.board_id === item.boardId);
    rows.push({
      question_id: questionId,
      board_id: item.boardId,
      subtopic_id: subtopicId,
      qualification: item.qualification,
      tier: item.tier,
      specification_reference: item.specificationReference || null,
      sort_order: existing?.sort_order ?? await nextSortOrder(admin, item.topicId),
      active: item.active,
    });
  }
  const { error: saveError } = await admin.from("question_placements").upsert(rows, { onConflict: "question_id,board_id" });
  if (saveError) throw saveError;
  const removed = (current ?? []).map((row) => row.board_id as string).filter((boardId) => !placements.some((item) => item.boardId === boardId));
  if (removed.length) {
    const { error: removeError } = await admin.from("question_placements").delete().eq("question_id", questionId).in("board_id", removed);
    if (removeError) throw removeError;
  }
  return null;
}

/** New questions go after the ones already in the topic. */
export async function nextSortOrder(admin: SupabaseClient, topicId: string): Promise<number> {
  const { data, error } = await admin.from("board_question_bank").select("sort_order").eq("topic_id", topicId).order("sort_order", { ascending: false }).limit(1).maybeSingle();
  if (error) throw error;
  return (data?.sort_order ?? -1) + 1;
}
