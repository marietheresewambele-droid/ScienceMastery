import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminApiAuth";
import { adminFailure, fetchAll, slugify } from "@/lib/boardAdmin";
import { SUBJECTS } from "@/data/topics/registry";
import { COVERAGE_VALUES } from "@/lib/courseVisibility";

/** First parts of addresses that already mean something else on the site. */
const RESERVED = new Set([
  ...SUBJECTS.map((subject) => subject.id as string),
  "admin", "api", "auth", "challenge-me", "contact", "cookies", "courses", "dashboard", "forgot-password", "login", "practice", "privacy", "reset-password", "signup", "terms",
]);

interface CountRow { board_id: string; topic_id: string; qualification: string; active: boolean }

/** Every exam board with its topics and how many questions each one has. */
export async function GET(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if ("error" in auth) return auth.error;
    const [boards, topics, rows] = await Promise.all([
      auth.admin.from("exam_boards").select("id,code,name,combined_published,triple_published").order("sort_order").order("name"),
      auth.admin.from("topics").select("id,board_id,subject_id,number,name,slug,separate_only").order("subject_id").order("number"),
      fetchAll<CountRow>((from, to) => auth.admin.from("board_question_bank").select("board_id,topic_id,qualification,active").order("board_id").order("id").range(from, to)),
    ]);
    if (boards.error || topics.error) throw boards.error || topics.error;
    const counts = new Map<string, { combined: number; triple: number; draft: number }>();
    for (const row of rows) {
      const count = counts.get(row.topic_id) ?? { combined: 0, triple: 0, draft: 0 };
      if (!row.active) count.draft += 1;
      else {
        count.triple += 1;
        if (row.qualification === COVERAGE_VALUES[0]) count.combined += 1;
      }
      counts.set(row.topic_id, count);
    }
    return NextResponse.json({
      boards: (boards.data ?? []).map((board) => ({
        id: board.id,
        code: board.code,
        name: board.name,
        combinedPublished: board.combined_published,
        triplePublished: board.triple_published,
        topics: (topics.data ?? []).filter((topic) => topic.board_id === board.id).map((topic) => ({
          id: topic.id, subject: topic.subject_id, number: topic.number, name: topic.name, slug: topic.slug, separateOnly: topic.separate_only,
          ...(counts.get(topic.id) ?? { combined: 0, triple: 0, draft: 0 }),
        })),
      })),
    });
  } catch (error) {
    return adminFailure(error, "Exam boards could not be loaded.");
  }
}

/** Adds an exam board. It starts hidden from students and empty. */
export async function POST(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if ("error" in auth) return auth.error;
    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const code = typeof body?.code === "string" ? body.code.trim().toUpperCase() : "";
    const id = slugify(name);
    if (!name || name.length > 60 || !/^[a-z][a-z0-9-]{1,30}$/.test(id)) return NextResponse.json({ error: "Give the board a name that starts with a letter, such as OCR Gateway." }, { status: 400 });
    if (RESERVED.has(id)) return NextResponse.json({ error: `"${name}" is already used by another page on the site. Choose a different name.` }, { status: 400 });
    if (!/^[A-Z]{2,6}$/.test(code)) return NextResponse.json({ error: "The short code must be 2 to 6 letters, such as OCR." }, { status: 400 });
    if (["BIO", "CHEM", "PHYS"].includes(code)) return NextResponse.json({ error: "BIO, CHEM and PHYS are already used for subjects. Choose a different short code." }, { status: 400 });
    const { error } = await auth.admin.from("exam_boards").insert({ id, code, name });
    if (error?.code === "23505") return NextResponse.json({ error: "There is already a board with that name or short code." }, { status: 409 });
    if (error) throw error;
    return NextResponse.json({ id }, { status: 201 });
  } catch (error) {
    return adminFailure(error, "The exam board could not be added.");
  }
}
