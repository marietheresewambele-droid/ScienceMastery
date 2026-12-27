import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminApiAuth";
import { adminFailure, checkBoardWorkbook, fetchAll, saveBoardWorkbook } from "@/lib/boardAdmin";
import { buildBoardWorkbook, parseBoardWorkbook, type BoardTopicRow } from "@/lib/boardWorkbook";
import { MAX_WORKBOOK_BYTES, WORKBOOK_TOO_LARGE } from "@/lib/workbookLimits";
import type { Subject } from "@/types/questions";

type Params = { params: Promise<{ boardId: string }> };
interface PlacedQuestion { id: string; subject: Subject; topic_number: number; subtopic: string; qualification: string; tier: string; specification_reference: string | null; question: string }

async function findBoard(admin: Extract<Awaited<ReturnType<typeof requireAdmin>>, { admin: unknown }>["admin"], boardId: string) {
  const { data, error } = await admin.from("exam_boards").select("id,code,name").eq("id", boardId).maybeSingle();
  if (error) throw error;
  return data as { id: string; code: string | null; name: string } | null;
}

/** Downloads the board's topics and placements in the format POST reads. */
export async function GET(request: Request, { params }: Params) {
  try {
    const auth = await requireAdmin(request);
    if ("error" in auth) return auth.error;
    const { boardId } = await params;
    const board = await findBoard(auth.admin, boardId);
    if (!board) return NextResponse.json({ error: "Exam board not found." }, { status: 404 });
    const { data: topics, error } = await auth.admin.from("topics").select("subject_id,number,name,description,separate_only,subtopics(name,sort_order)").eq("board_id", boardId).order("subject_id").order("number");
    if (error) throw error;
    const rows = await fetchAll<PlacedQuestion>((from, to) => auth.admin.from("board_question_bank")
      .select("id,subject,topic_number,subtopic,qualification,tier,specification_reference,question").eq("board_id", boardId)
      .order("subject").order("topic_number").order("subtopic_order").order("sort_order").order("id").range(from, to));
    const file = buildBoardWorkbook(
      (topics ?? []).map((topic): BoardTopicRow => ({
        subject: topic.subject_id, number: topic.number, name: topic.name, description: topic.description, separateOnly: topic.separate_only,
        subtopics: [...topic.subtopics].sort((left, right) => left.sort_order - right.sort_order).map((subtopic) => subtopic.name),
      })),
      rows.map((row) => ({ questionId: row.id, subject: row.subject, topicNumber: row.topic_number, subtopic: row.subtopic, qualification: row.qualification, tier: row.tier, specificationReference: row.specification_reference ?? "", question: row.question })),
    );
    return new NextResponse(new Uint8Array(file), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" } });
  } catch (error) {
    return adminFailure(error, "The workbook could not be made.");
  }
}

/** Checks a board workbook, and saves it when `save` is "true". Nothing is saved while there is an error. */
export async function POST(request: Request, { params }: Params) {
  try {
    const auth = await requireAdmin(request);
    if ("error" in auth) return auth.error;
    const { boardId } = await params;
    const board = await findBoard(auth.admin, boardId);
    if (!board) return NextResponse.json({ error: "Exam board not found." }, { status: 404 });
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File) || !file.name.toLowerCase().endsWith(".xlsx")) return NextResponse.json({ error: "Choose an .xlsx file." }, { status: 400 });
    if (file.size > MAX_WORKBOOK_BYTES) return NextResponse.json({ error: WORKBOOK_TOO_LARGE }, { status: 413 });
    const workbook = parseBoardWorkbook(Buffer.from(await file.arrayBuffer()));
    const check = await checkBoardWorkbook(auth.admin, board, workbook);
    const save = formData.get("save") === "true";
    if (save && check.errors.length) return NextResponse.json({ error: "The workbook has errors, so nothing was saved.", errors: check.errors }, { status: 422 });
    if (save) await saveBoardWorkbook(auth.admin, board, workbook, check, formData.get("publishNew") === "true");
    return NextResponse.json({ saved: save, errors: check.errors, summary: check.summary });
  } catch (error) {
    return adminFailure(error, "The workbook could not be read or saved.");
  }
}
