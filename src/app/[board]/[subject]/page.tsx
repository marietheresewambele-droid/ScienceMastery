import { notFound } from "next/navigation";
import SubjectPage from "@/components/courses/SubjectPage";
import { SUBJECTS } from "@/data/topics/registry";

/** Every exam board except AQA, whose pages are at /biology, /chemistry and /physics. */
export default async function BoardSubjectPage({ params }: { params: Promise<{ board: string; subject: string }> }) {
  const { board, subject: requested } = await params;
  const subject = SUBJECTS.find((item) => item.id === requested)?.id;
  if (!subject) notFound();
  return <SubjectPage subject={subject} board={board} />;
}
