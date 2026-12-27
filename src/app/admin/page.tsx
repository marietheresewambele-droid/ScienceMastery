import Link from "next/link";

const SECTIONS = [
  { href: "/admin/questions", title: "Questions", text: "Find, edit, publish and delete questions, and choose which exam boards each one is on." },
  { href: "/admin/boards", title: "Exam boards", text: "Add a board, see how many questions each topic has, and show or hide its courses for students." },
  { href: "/admin/questions/upload", title: "Import", text: "Upload new questions from a BrainSoma workbook. You see a preview before anything is saved." },
  { href: "/admin/analytics", title: "Students", text: "Accounts, hint use, incorrect answers, bookmarks and the topics students find hardest." },
];

export default function AdminHomePage() {
  return (
    <main className="min-h-screen bg-cream px-4 py-10 text-ink sm:px-6">
      <div className="mx-auto max-w-4xl">
        <h1 className="font-display text-4xl font-bold">Admin</h1>
        <p className="mt-3 max-w-2xl text-ink-soft">What do you want to work on?</p>
        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {SECTIONS.map((section) => (
            <Link key={section.href} href={section.href} className="sm-panel block p-6 transition hover:-translate-y-1">
              <h2 className="font-display text-xl font-bold">{section.title}</h2>
              <p className="mt-2 text-sm leading-6 text-ink-soft">{section.text}</p>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
