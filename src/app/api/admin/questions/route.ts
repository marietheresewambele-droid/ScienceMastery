import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminApiAuth";
import { adminFailure, boardParam } from "@/lib/boardAdmin";
import { applyQuestionFilters } from "@/lib/questionFilters";
import { catalogColumns, parseQuestionInput, savePlacements } from "@/lib/questionBankAdmin";

const PAGE_SIZE_MAX = 100;
const BANK_FIELDS = "id,legacy_id,board_id,subject,topic_id,topic_number,topic,topic_slug,subtopic,subtopic_order,specification_reference,question,model_answer,marks,assessment_objective,qualification,tier,grade,question_type,key_terms,source_notes,sort_order,active,created_at";
const PLACEMENT_FIELDS = "id,board_id,topic_id,subtopic,qualification,tier,specification_reference,active";

/** One page of a board's questions, each with every board it appears on. */
export async function GET(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if ("error" in auth) return auth.error;

    const params = new URL(request.url).searchParams;
    const board = boardParam(params);
    const page = Math.max(1, Number(params.get("page") || "1") || 1);
    const pageSize = Math.min(PAGE_SIZE_MAX, Math.max(1, Number(params.get("pageSize") || "50") || 50));
    const query = applyQuestionFilters(auth.admin.from("board_question_bank").select(BANK_FIELDS, { count: "exact" }).eq("board_id", board), params);
    const onBoard = () => auth.admin.from("question_placements").select("question_id", { count: "exact", head: true }).eq("board_id", board);

    const from = (page - 1) * pageSize;
    const [{ data: rows, error, count }, { count: allCount, error: totalError }, { count: activeCount, error: activeError }] = await Promise.all([
      query.order("subject").order("topic_number").order("subtopic_order").order("sort_order").order("id").range(from, from + pageSize - 1),
      onBoard(),
      onBoard().eq("active", true),
    ]);
    if (error || totalError || activeError) throw error || totalError || activeError;

    const { data: placements, error: placementError } = await auth.admin.from("board_question_bank").select(PLACEMENT_FIELDS).in("id", (rows ?? []).map((row) => row.id));
    if (placementError) throw placementError;
    const all = allCount ?? 0;
    const activeTotal = activeCount ?? 0;

    return NextResponse.json({
      rows: (rows ?? []).map((row) => ({ ...row, placements: (placements ?? []).filter((item) => item.id === row.id) })),
      total: count ?? 0,
      page,
      pageSize,
      totals: { all, active: activeTotal, inactive: all - activeTotal },
    });
  } catch (error) {
    return adminFailure(error, "Questions could not be loaded. Check the Supabase server configuration.");
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if ("error" in auth) return auth.error;

    const parsed = parseQuestionInput(await request.json().catch(() => null));
    if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const { input, placements } = parsed;

    // Hidden until its placements are saved. The database copies the AQA placement's tags back onto this row.
    const { error } = await auth.admin.from("question_catalog").insert({ id: input.id, ...catalogColumns(input), qualification: placements[0].qualification, tier: placements[0].tier, active: false });
    if (error?.code === "23505") return NextResponse.json({ error: "That question ID already exists. Close this window, reload the page and add the question again." }, { status: 409 });
    if (error) throw error;
    try {
      const problem = await savePlacements(auth.admin, input.id, placements);
      if (problem) {
        await auth.admin.from("question_catalog").delete().eq("id", input.id);
        return NextResponse.json({ error: problem }, { status: 400 });
      }
    } catch (placementError) {
      await auth.admin.from("question_catalog").delete().eq("id", input.id);
      throw placementError;
    }
    return NextResponse.json({ saved: true, id: input.id }, { status: 201 });
  } catch (error) {
    return adminFailure(error, "The question could not be saved. Check the Supabase server configuration.");
  }
}
