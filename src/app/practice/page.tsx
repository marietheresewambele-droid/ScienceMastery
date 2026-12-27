import RevisionCenter, { type Mode } from "@/components/revision/RevisionCenter";
import { DEFAULT_BOARD } from "@/lib/boardTopics";

const MODES: Mode[] = ["flashcards", "exam", "bookmarks", "due"];

export default async function PracticePage({
  searchParams,
}: {
  searchParams: Promise<{
    mode?: string;
    subject?: string;
    topic?: string;
    subtopic?: string;
    board?: string;
  }>;
}) {
  const params = await searchParams;
  // Older links (mixed / adaptive practice) fall back to spaced-repetition practice.
  const mode = MODES.find((value) => value === params.mode) ?? "flashcards";

  // Links to an AQA topic made before other exam boards existed do not name a board.
  const board = params.board ?? (params.topic ? DEFAULT_BOARD : undefined);

  return (
    <RevisionCenter
      key={`${mode}:${params.subject}:${params.topic}:${params.subtopic}:${board}`}
      initialMode={mode}
      initialSubject={params.subject}
      initialTopic={params.topic}
      initialSubtopic={params.subtopic}
      board={board}
    />
  );
}
