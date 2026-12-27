import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminApiAuth";
import { adminFailure } from "@/lib/boardAdmin";
import { DEFAULT_BOARD } from "@/lib/boardTopics";

/** Shows or hides a board's Combined or Triple course for students. */
export async function PATCH(request: Request, { params }: { params: Promise<{ boardId: string }> }) {
  try {
    const auth = await requireAdmin(request);
    if ("error" in auth) return auth.error;
    const { boardId } = await params;
    if (boardId === DEFAULT_BOARD) return NextResponse.json({ error: "AQA is always available to students." }, { status: 400 });
    const body = await request.json().catch(() => null);
    const changes: Record<string, boolean> = {};
    if (typeof body?.combinedPublished === "boolean") changes.combined_published = body.combinedPublished;
    if (typeof body?.triplePublished === "boolean") changes.triple_published = body.triplePublished;
    if (!Object.keys(changes).length) return NextResponse.json({ error: "Choose a course to publish or hide." }, { status: 400 });
    if (changes.combined_published || changes.triple_published) {
      let published = auth.admin.from("question_placements").select("question_id", { count: "exact", head: true }).eq("board_id", boardId).eq("active", true);
      if (!changes.triple_published) published = published.eq("qualification", "Combined and Separate Science");
      const { count, error } = await published;
      if (error) throw error;
      if (!count) return NextResponse.json({ error: "This course has no published questions yet, so students would see empty pages." }, { status: 400 });
    }
    const { data, error } = await auth.admin.from("exam_boards").update(changes).eq("id", boardId).select("id");
    if (error) throw error;
    if (!data?.length) return NextResponse.json({ error: "Exam board not found." }, { status: 404 });
    return NextResponse.json({ saved: true });
  } catch (error) {
    return adminFailure(error, "The exam board could not be changed.");
  }
}
