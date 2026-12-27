import { notFound } from "next/navigation";
import TopicPage from "@/components/topic/TopicPage";
import { SUBJECTS } from "@/data/topics/registry";

/** Every exam board except AQA, whose topics are at addresses like /biology/ecology. */
export default async function BoardTopicPage({ params }: { params: Promise<{ board: string; subject: string; topic: string }> }) {
  const { board, subject: requested, topic } = await params;
  const subject = SUBJECTS.find((item) => item.id === requested)?.id;
  if (!subject) notFound();
  return <TopicPage subject={subject} slug={topic} board={board} />;
}
