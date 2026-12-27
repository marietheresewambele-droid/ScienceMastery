import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminApiAuth";
import { adminFailure, boardParam, fetchAll } from "@/lib/boardAdmin";
import { COMBINATIONS, visibleTo } from "@/lib/courseVisibility";
import type { Subject } from "@/types/questions";

/** How many published questions a student on each course of a board has. */
export async function GET(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if ("error" in auth) return auth.error;
    const board = boardParam(new URL(request.url).searchParams);
    const rows = await fetchAll<{ subject: Subject; qualification: string; tier: string }>((from, to) =>
      auth.admin.from("board_question_bank").select("subject,qualification,tier").eq("board_id", board).eq("active", true).order("id").range(from, to));
    return NextResponse.json({
      combinations: COMBINATIONS.map((combination) => {
        const seen = rows.filter((row) => visibleTo(row, combination.pathway, combination.tier));
        const count = (subject: Subject) => seen.filter((row) => row.subject === subject).length;
        return { ...combination, total: seen.length, subjects: { biology: count("biology"), chemistry: count("chemistry"), physics: count("physics") } };
      }),
    });
  } catch (error) {
    return adminFailure(error, "Question counts could not be loaded.");
  }
}
