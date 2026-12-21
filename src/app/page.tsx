import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { AuthButtons } from "@/components/auth/AuthButtons";
import { Reveal } from "@/components/landing/Reveal";

const subjects = [
  { name: "Biology", topics: 7, questions: 595, route: "/biology", colour: "var(--color-moss)", soft: "var(--color-moss-soft)" },
  { name: "Chemistry", topics: 10, questions: 613, route: "/chemistry", colour: "var(--color-teal)", soft: "var(--color-teal-soft)" },
  { name: "Physics", topics: 8, questions: 182, route: "/physics", colour: "var(--color-orange)", soft: "var(--color-orange-soft)" },
];

// Matches the review schedule in lib/adaptive-engine.ts (retrievalDays).
const reviews = [
  { label: "Today", x: 40 },
  { label: "1 week", x: 130 },
  { label: "2 weeks", x: 220 },
  { label: "1 month", x: 310 },
  { label: "2 months", x: 400 },
];

/** One full-height scroll section: big heading and short copy on one side, a picture on the other. */
function Feature({ id, eyebrow, title, children, art, flip = false, tint = false }: { id?: string; eyebrow: string; title: string; children: ReactNode; art: ReactNode; flip?: boolean; tint?: boolean }) {
  return <section id={id} className={`flex min-h-[80vh] items-center py-20 ${tint ? "bg-cream-soft" : ""}`}>
    <div className={`mx-auto grid w-full max-w-6xl items-center gap-12 px-6 md:gap-20 lg:grid-cols-2`}>
      <Reveal className={flip ? "lg:order-2" : ""}>
        <p className="text-sm font-bold uppercase tracking-widest text-orange-dark">{eyebrow}</p>
        <h2 className="mt-4 font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl">{title}</h2>
        <div className="mt-6 max-w-lg space-y-4 text-lg leading-8 text-ink-soft">{children}</div>
      </Reveal>
      <Reveal delay={150} className={`mx-auto w-full max-w-md ${flip ? "lg:order-1" : ""}`}>{art}</Reveal>
    </div>
  </section>;
}

const SubjectsArt = <div className="space-y-4">
  {subjects.map((subject, i) => <Link key={subject.name} href={subject.route} className="sm-panel-sm flex items-center justify-between p-5 transition hover:-translate-y-1" style={{ backgroundColor: subject.soft, marginLeft: `${i * 1.5}rem`, marginRight: `${(2 - i) * 1.5}rem` }}>
    <span className="flex items-center gap-3">
      <span className="h-4 w-4 rounded-full border-2 border-ink" style={{ backgroundColor: subject.colour }} />
      <span className="font-display text-xl font-bold">{subject.name}</span>
    </span>
    <span className="text-right text-sm font-bold text-ink-soft">{subject.topics} topics<br />{subject.questions} questions</span>
  </Link>)}
</div>;

const SpacedArt = <div className="sm-panel p-6">
  <svg viewBox="0 0 440 200" className="w-full" role="img" aria-label="Memory fades between reviews, and each review lifts it back up and makes it fade more slowly.">
    <line x1="20" y1="170" x2="430" y2="170" stroke="var(--color-ink)" strokeWidth="2" />
    <path d="M40 30 C 70 110, 100 120, 130 125 L130 30 C 165 90, 195 100, 220 104 L220 30 C 260 70, 290 80, 310 82 L310 30 C 350 52, 380 58, 400 60 L400 30 C 410 34, 420 37, 430 38" fill="none" stroke="var(--color-orange)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    {reviews.map((r) => <g key={r.label}>
      <circle cx={r.x} cy="30" r="8" fill="var(--color-yellow)" stroke="var(--color-ink)" strokeWidth="2" />
      <text x={r.x} y="192" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--color-ink-soft)">{r.label}</text>
    </g>)}
  </svg>
  <p className="mt-3 text-center text-sm font-bold text-ink-soft">Each review makes the memory last longer</p>
</div>;

const ExamArt = <div className="relative">
  <div className="absolute -inset-4 rotate-3 rounded-[2rem] border-2 border-ink bg-yellow-soft" />
  <div className="sm-panel relative p-7">
    <div className="flex gap-2"><span className="rounded-md border-2 border-ink bg-moss-soft px-3 py-1 text-xs font-bold text-moss-dark">Biology</span><span className="sm-tag px-3 py-1 text-xs">6 marks</span></div>
    <h3 className="mt-5 font-display text-xl font-semibold leading-8">Explain how vaccination gives an individual immunity.</h3>
    <div className="mt-5 space-y-3 text-sm leading-6 text-ink-soft"><p>✓ A vaccine contains dead or inactive pathogen material, or antigens.</p><p>✓ Antigens stimulate lymphocytes to produce specific antibodies.</p><p className="text-ink-soft/60">□ Memory cells remain…</p></div>
  </div>
</div>;

const ProgressArt = <div className="sm-panel space-y-5 p-7">
  {[["Cell Biology", 92, "var(--color-moss)"], ["Bonding", 74, "var(--color-teal)"], ["Electricity", 38, "var(--color-orange)"]].map(([name, pct, colour]) => <div key={name as string}>
    <div className="flex justify-between text-sm font-bold"><span>{name}</span><span className="text-ink-soft">{pct}%</span></div>
    <div className="mt-2 h-4 overflow-hidden rounded-full border-2 border-ink bg-card"><div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: colour as string }} /></div>
  </div>)}
  <p className="rounded-xl border-2 border-ink bg-yellow-soft px-4 py-3 text-sm font-bold">Next up: Electricity, series and parallel circuits</p>
</div>;

export default function Home() {
  return <main className="min-h-screen bg-cream text-ink">
    <header className="sticky top-0 z-50 bg-cream/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2">
          <Image src="/brainsoma-logo.png" alt="" width={36} height={36} priority />
          <span className="font-display text-2xl font-bold tracking-tight">Brain<span className="text-orange">Soma</span></span>
        </Link>
        <AuthButtons variant="landing" />
      </div>
    </header>

    <section className="flex min-h-[calc(100vh-4rem)] flex-col">
      <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-6 py-12 lg:grid-cols-2 lg:gap-20">
        <div className="sm-float mx-auto w-56 sm:w-72 lg:w-full lg:max-w-md">
          <Image src="/brainsoma-logo.png" alt="BrainSoma brain logo" width={480} height={480} priority className="h-auto w-full" />
        </div>
        <div className="text-center lg:text-left">
          <h1 className="font-display text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl xl:text-6xl">The free, smart way to master <span className="text-orange">GCSE Science.</span></h1>
          <p className="mx-auto mt-6 max-w-md text-lg leading-8 text-ink-soft lg:mx-0">Biology, Chemistry and Physics for AQA, with exam-style questions that come back right when you need them.</p>
          <div className="mx-auto mt-9 flex max-w-sm flex-col gap-3 lg:mx-0">
            <Link href="/signup" className="sm-btn bg-orange px-6 py-4 text-lg text-white">Get started</Link>
            <Link href="/login" className="sm-btn bg-card px-6 py-4 text-lg text-ink">I already have an account</Link>
          </div>
        </div>
      </div>
      <nav aria-label="Subjects" className="border-t-2 border-cream-soft">
        <div className="mx-auto flex max-w-6xl items-center justify-center gap-8 px-6 py-5 text-sm font-bold uppercase tracking-widest text-ink-soft sm:gap-16">
          {subjects.map((subject) => <Link key={subject.name} href={subject.route} className="flex items-center gap-2 hover:text-ink"><span className="h-3 w-3 rounded-full" style={{ backgroundColor: subject.colour }} />{subject.name}</Link>)}
        </div>
      </nav>
    </section>

    <Feature id="science" eyebrow="Science covered" title="Every science. Every topic." art={SubjectsArt} tint>
      <p>All three AQA GCSE sciences in one place: 25 topics and 1,390 exam-style questions, each with a model answer.</p>
      <p>Pick a subject, choose a topic, and start practising in seconds.</p>
    </Feature>

    <section id="how-it-works" className="py-24">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal className="text-center">
          <p className="text-sm font-bold uppercase tracking-widest text-orange-dark">How it works</p>
          <h2 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-5xl">Three steps, every day.</h2>
        </Reveal>
        <div className="mt-14 grid gap-10 md:grid-cols-3">
          {[
            ["1", "Pick a topic", "Choose a science and the topic you want to work on.", "var(--color-moss)"],
            ["2", "Answer from memory", "Write your answer first, then reveal the marking points and rate how you did.", "var(--color-teal)"],
            ["3", "Come back to review", "BrainSoma schedules each question to return just before you would forget it.", "var(--color-orange)"],
          ].map(([n, title, copy, colour], i) => <Reveal key={n} delay={i * 120} className="text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-ink font-display text-2xl font-bold text-white shadow-[3px_3px_0_0_var(--color-ink)]" style={{ backgroundColor: colour }}>{n}</span>
            <h3 className="mt-5 font-display text-2xl font-bold">{title}</h3>
            <p className="mx-auto mt-3 max-w-xs leading-7 text-ink-soft">{copy}</p>
          </Reveal>)}
        </div>
      </div>
    </section>

    <Feature id="spaced-repetition" eyebrow="Spaced repetition" title="Remember it on exam day." art={SpacedArt} flip tint>
      <p>Get a question right and it comes back in a week, then two, then a month. Get it wrong and you will see it again today.</p>
      <p>A few minutes of reviews a day turns short-term cramming into knowledge that lasts.</p>
    </Feature>

    <Feature eyebrow="Exam practice" title="Practise like the real thing." art={ExamArt}>
      <p>Answer from memory, then check yourself against AQA-style marking points.</p>
      <p>Switch to exam mode for a scored session across the topics you choose.</p>
    </Feature>

    <Feature eyebrow="Progress" title="Know what to revise next." art={ProgressArt} flip tint>
      <p>See how far you have got in every topic, spot your weak areas, and get a clear next step every time you log in.</p>
    </Feature>

    <section className="bg-orange py-28 text-center text-white">
      <Reveal className="mx-auto max-w-2xl px-6">
        <h2 className="font-display text-4xl font-bold leading-tight tracking-tight sm:text-6xl">Revise smarter, starting today.</h2>
        <Link href="/signup" className="sm-btn mt-10 bg-card px-10 py-4 text-lg text-ink">Get started, it&apos;s free</Link>
      </Reveal>
    </section>

    <footer className="bg-ink py-10 text-cream/60">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 sm:flex-row">
        <span className="font-display text-xl font-bold text-cream">Brain<span className="text-yellow">Soma</span></span>
        <p className="text-sm">Free AQA GCSE Biology, Chemistry and Physics revision.</p>
      </div>
    </footer>
  </main>;
}
