"use client";

import AchievementBadge, { type BadgeColour, type BadgeShape } from "@/components/revision/AchievementBadge";

interface DashboardTopic {
  topic: { title: string };
  completed: number;
  total: number;
  percent: number;
}

interface DashboardSubject {
  subject: string;
  completed: number;
  total: number;
}

interface AchievementsProps {
  completed: number;
  total: number;
  bookmarks: number;
  subjects: DashboardSubject[];
  topics: DashboardTopic[];
  /** Number of courses on the dashboard. */
  courses?: number;
  /** Average secure-mastery percentage across subjects. */
  mastery?: number;
  /** Consecutive study days, best ever, and days the daily goal was met. */
  streak?: number;
  bestStreak?: number;
  goalDays?: number;
}

interface Achievement {
  id: string;
  badge: string;
  title: string;
  description: string;
  unlocked: boolean;
  colour: BadgeColour;
  group: GroupId;
}

type GroupId = "questions" | "topics" | "mastery" | "collection" | "habits";

/** Each group of badges shares a silhouette and colour so families read at a glance. */
const GROUPS: { id: GroupId; title: string; shape: BadgeShape; colour: BadgeColour }[] = [
  { id: "questions", title: "Questions answered", shape: "medal", colour: "orange" },
  { id: "topics", title: "Topics & subjects", shape: "hexagon", colour: "moss" },
  { id: "mastery", title: "Mastery", shape: "shield", colour: "teal" },
  { id: "habits", title: "Streaks & goals", shape: "star", colour: "yellow" },
  { id: "collection", title: "Bookmarks & courses", shape: "square", colour: "orange" },
];

export default function Achievements({ completed, total, bookmarks, subjects, topics, courses = 0, mastery = 0, streak = 0, bestStreak = 0, goalDays = 0 }: AchievementsProps) {
  const topicsFinished = topics.filter((t) => t.total > 0 && t.percent >= 100).length;
  const topicsStarted = topics.filter((t) => t.completed > 0).length;
  const subjectSpecialist = subjects.some((s) => s.total > 0 && s.completed >= s.total);
  const allRounder = subjects.every((s) => s.completed > 0);
  const subjectDone = (name: string, amount: number) => (subjects.find((s) => s.subject === name)?.completed ?? 0) >= amount;
  const subjectHalf = subjects.some((s) => s.total > 0 && s.completed / s.total >= 0.5);

  const groupOf: Record<string, GroupId> = {};
  const milestone = (id: string, badge: string, title: string, description: string, unlocked: boolean): Achievement => {
    const group = groupOf[id];
    return { id, badge, title, description, unlocked, group, colour: GROUPS.find((g) => g.id === group)!.colour };
  };
  const assign = (group: GroupId, ids: string[]) => ids.forEach((id) => (groupOf[id] = group));
  assign("questions", ["first-steps", "ten", "quarter-century", "fifty", "century-club", "two-fifty", "deep-diver", "five-hundred", "thousand", "completionist"]);
  assign("topics", ["explorer", "globetrotter", "topic-champion", "topic-trio", "topic-collector", "halfway", "subject-specialist", "all-rounder", "biologist", "chemist", "physicist"]);
  assign("mastery", ["secure-25", "secure-50", "secure-75"]);
  assign("collection", ["first-bookmark", "curator", "archivist", "first-course", "course-collector"]);
  assign("habits", ["streak-3", "streak-7", "streak-14", "streak-30", "goal-1", "goal-7"]);

  const achievements: Achievement[] = [
    milestone("first-steps", "1", "First Steps", "Answer your first mastery question.", completed >= 1),
    milestone("ten", "10", "Warm-Up", "Complete 10 questions.", completed >= 10),
    milestone("quarter-century", "25", "Quick Learner", "Complete 25 questions.", completed >= 25),
    milestone("fifty", "50", "Half Century", "Complete 50 questions.", completed >= 50),
    milestone("century-club", "100", "Century Club", "Complete 100 questions.", completed >= 100),
    milestone("two-fifty", "250", "Quarter Thousand", "Complete 250 questions.", completed >= 250),
    milestone("deep-diver", "300", "Deep Diver", "Complete 300 questions.", completed >= 300),
    milestone("five-hundred", "500", "Unstoppable", "Complete 500 questions.", completed >= 500),
    milestone("thousand", "1K", "Question Master", "Complete 1,000 questions.", completed >= 1000),
    milestone("explorer", "3", "Explorer", "Start 3 different topics.", topicsStarted >= 3),
    milestone("globetrotter", "10", "Globetrotter", "Start 10 different topics.", topicsStarted >= 10),
    milestone("topic-champion", "1", "Topic Champion", "Finish every question in one topic.", topicsFinished >= 1),
    milestone("topic-trio", "3", "Topic Trio", "Finish every question in 3 topics.", topicsFinished >= 3),
    milestone("topic-collector", "5", "Topic Collector", "Finish every question in 5 topics.", topicsFinished >= 5),
    milestone("halfway", "50%", "Halfway There", "Complete half of a whole subject.", subjectHalf),
    milestone("subject-specialist", "", "Subject Specialist", "Finish every question in a whole subject.", subjectSpecialist),
    milestone("all-rounder", "", "All-Rounder", "Attempt questions in Biology, Chemistry and Physics.", allRounder),
    milestone("biologist", "50", "Budding Biologist", "Complete 50 Biology questions.", subjectDone("biology", 50)),
    milestone("chemist", "50", "Keen Chemist", "Complete 50 Chemistry questions.", subjectDone("chemistry", 50)),
    milestone("physicist", "50", "Future Physicist", "Complete 50 Physics questions.", subjectDone("physics", 50)),
    milestone("secure-25", "25%", "Getting Secure", "Reach 25% secure mastery.", mastery >= 25),
    milestone("secure-50", "50%", "Mastery Builder", "Reach 50% secure mastery.", mastery >= 50),
    milestone("secure-75", "75%", "Mastery Expert", "Reach 75% secure mastery.", mastery >= 75),
    milestone("first-bookmark", "1", "Bookworm", "Bookmark your first question.", bookmarks >= 1),
    milestone("curator", "10", "Curator", "Bookmark 10 questions to revisit.", bookmarks >= 10),
    milestone("archivist", "25", "Archivist", "Bookmark 25 questions to revisit.", bookmarks >= 25),
    milestone("first-course", "1", "Course Chosen", "Add your first course to the dashboard.", courses >= 1),
    milestone("course-collector", "3", "Course Collector", "Add 3 courses to the dashboard.", courses >= 3),
    milestone("streak-3", "3d", "On a Roll", "Study 3 days in a row.", Math.max(streak, bestStreak) >= 3),
    milestone("streak-7", "7d", "Week Warrior", "Study 7 days in a row.", Math.max(streak, bestStreak) >= 7),
    milestone("streak-14", "14d", "Fortnight Focus", "Study 14 days in a row.", Math.max(streak, bestStreak) >= 14),
    milestone("streak-30", "30d", "Unbreakable", "Study 30 days in a row.", Math.max(streak, bestStreak) >= 30),
    milestone("goal-1", "1", "Goal Getter", "Hit your daily goal once.", goalDays >= 1),
    milestone("goal-7", "7", "Habit Builder", "Hit your daily goal on 7 days.", goalDays >= 7),
    milestone("completionist", "90%", "Completionist", "Complete 90% of every question available.", total > 0 && completed / total >= 0.9),
  ];

  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const recent = achievements.filter((a) => a.unlocked).slice(-5);

  return (
    <details className="sm-panel group p-6">
      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-bold">Achievements</h2>
          <p className="mt-1 text-sm text-ink-soft">
            {unlockedCount}/{achievements.length} badges unlocked. Tap to {""}
            <span className="group-open:hidden">see them all</span>
            <span className="hidden group-open:inline">hide them</span>.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden items-center -space-x-3 sm:flex group-open:sm:hidden" aria-hidden="true">
            {recent.map((a) => (
              <AchievementBadge key={a.id} id={a.id} shape={shapeOf(a.group)} colour={a.colour} unlocked size={40} />
            ))}
          </div>
          <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-ink bg-yellow font-display text-lg font-bold transition-transform group-open:rotate-180" aria-hidden="true">
            ⌄
          </span>
        </div>
        <div className="h-3 w-full overflow-hidden rounded-full border-2 border-ink bg-cream-soft">
          <div className="h-full bg-orange" style={{ width: `${Math.round((unlockedCount / achievements.length) * 100)}%` }} />
        </div>
      </summary>

      <div className="mt-6 space-y-8">
        {GROUPS.map((group) => {
          const items = achievements.filter((a) => a.group === group.id);
          return (
            <section key={group.id}>
              <h3 className="flex items-baseline justify-between font-display text-base font-bold">
                {group.title}
                <span className="text-xs font-bold text-ink-soft">
                  {items.filter((a) => a.unlocked).length}/{items.length}
                </span>
              </h3>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {items.map((achievement) => (
                  <div
                    key={achievement.id}
                    className={`flex flex-col items-center rounded-xl border-2 p-4 text-center transition ${
                      achievement.unlocked ? "border-ink bg-card" : "border-ink/25 bg-cream-soft"
                    }`}
                  >
                    <AchievementBadge
                      id={achievement.id}
                      shape={group.shape}
                      colour={achievement.colour}
                      unlocked={achievement.unlocked}
                      tier={achievement.badge || undefined}
                    />
                    <p className={`mt-3 font-display text-sm font-semibold ${achievement.unlocked ? "text-ink" : "text-ink-soft/60"}`}>
                      {achievement.title}
                    </p>
                    <p className={`mt-1 text-xs leading-5 ${achievement.unlocked ? "text-ink-soft" : "text-ink-soft/50"}`}>
                      {achievement.description}
                    </p>
                    {!achievement.unlocked && (
                      <p className="mt-2 text-[10px] font-bold uppercase tracking-widest text-ink-soft/50">Locked</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </details>
  );
}

function shapeOf(group: GroupId): BadgeShape {
  return GROUPS.find((g) => g.id === group)!.shape;
}
