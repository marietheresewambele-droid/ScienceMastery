import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminApiAuth";
import { adminFailure } from "@/lib/boardAdmin";
import { DEFAULT_BOARD } from "@/lib/boardTopics";

export async function POST(request: Request, { params }: { params: Promise<{ questionId: string }> }) {
  try {
    const auth = await requireAdmin(request);
    if ("error" in auth) return auth.error;

    const { questionId } = await params;
    const body = await request.json().catch(() => null);
    if (typeof body?.active !== "boolean") return NextResponse.json({ error: "active must be true or false." }, { status: 400 });

    // Retiring only stops a question being served on this board; student history is kept (no cascade).
    const board = typeof body.board === "string" && body.board ? body.board : DEFAULT_BOARD;
    const { data, error } = await auth.admin.from("question_placements").update({ active: body.active }).eq("question_id", questionId).eq("board_id", board).select("question_id");
    if (error) throw error;
    if (!data?.length) return NextResponse.json({ error: "Question not found." }, { status: 404 });
    return NextResponse.json({ active: body.active });
  } catch (error) {
    return adminFailure(error, "The question's published state could not be changed. Check the Supabase server configuration.");
  }
}
