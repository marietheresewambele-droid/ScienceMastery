import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminApiAuth";
import { adminFailure, fetchAll } from "@/lib/boardAdmin";
import { parseQuestionId } from "@/lib/questionId";

/** Every board's topics and subtopics for the admin dropdowns, plus the next free question number per topic. */
export async function GET(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if ("error" in auth) return auth.error;

    const [boards, topics, subtopics, ids] = await Promise.all([
      auth.admin.from("exam_boards").select("id,code,name").order("sort_order").order("name"),
      auth.admin.from("topics").select("id,board_id,subject_id,number,name,slug").order("subject_id").order("number"),
      fetchAll<{ topic_id: string; name: string }>((from, to) => auth.admin.from("subtopics").select("topic_id,name").order("sort_order").order("id").range(from, to)),
      fetchAll<{ id: string }>((from, to) => auth.admin.from("question_catalog").select("id").order("id").range(from, to)),
    ]);
    if (boards.error || topics.error) throw boards.error || topics.error;

    const highest = new Map<string, number>();
    for (const { id } of ids) {
      const topicId = parseQuestionId(id)?.topicId;
      if (topicId) highest.set(topicId, Math.max(highest.get(topicId) ?? 0, Number(id.slice(topicId.length + 2))));
    }

    return NextResponse.json({
      boards: boards.data ?? [],
      topics: (topics.data ?? []).map((topic) => ({
        id: topic.id as string,
        boardId: topic.board_id as string,
        subject: topic.subject_id as string,
        number: topic.number as number,
        name: topic.name as string,
        slug: topic.slug as string,
        subtopics: subtopics.filter((subtopic) => subtopic.topic_id === topic.id).map((subtopic) => subtopic.name),
        nextNumber: (highest.get(topic.id as string) ?? 0) + 1,
      })),
    });
  } catch (error) {
    return adminFailure(error, "Subjects and topics could not be loaded.");
  }
}
