import { Link } from "@tanstack/react-router";
import {
  Building2,
  CalendarCheck,
  ClipboardList,
  GraduationCap,
  IndianRupee,
  UserPlus,
} from "lucide-react";
import { useCurrentUserState } from "@/lib/auth/use-current-user";

const MODULES = [
  {
    title: "Institution",
    body: "One school or college, its year, classes and divisions.",
    icon: Building2,
  },
  {
    title: "Admission",
    body: "An enquiry becomes a student. Nothing is typed twice.",
    icon: UserPlus,
  },
  {
    title: "Students",
    body: "GR number, roll and guardian. Aadhaar is stored as the last four digits.",
    icon: GraduationCap,
  },
  {
    title: "Attendance",
    body: "Everyone starts present. Press P, A or L, then save the period.",
    icon: CalendarCheck,
  },
  {
    title: "Exams",
    body: "A mark cannot pass the maximum. The pass mark sits on the paper.",
    icon: ClipboardList,
  },
  {
    title: "Fees",
    body: "Structure, due and receipt. What is still unpaid stays on the desk.",
    icon: IndianRupee,
  },
] as const;

const START = [
  { n: "1", title: "Create a staff account", body: "The first person is the admin." },
  { n: "2", title: "Name the institution", body: "Board, year, and the first class." },
  { n: "3", title: "Open the desk", body: "Students, attendance, exams and fees." },
] as const;

export function Splash() {
  return (
    <main className="grid min-h-screen place-items-center bg-paper p-6">
      <div>
        <p className="font-display text-4xl text-ink">EduManage</p>
        <p className="mt-2 text-sm text-muted">Opening the school desk…</p>
      </div>
    </main>
  );
}

export function Welcome() {
  const { user } = useCurrentUserState();
  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-5">
          <a href="#top" className="font-display text-xl tracking-tight text-ink">
            EduManage
          </a>
          <nav className="flex items-center gap-3 text-sm font-semibold">
            <a href="#work" className="hidden text-muted sm:inline">
              Modules
            </a>
            {user ? (
              <Link to="/desk" className="inline-flex h-11 items-center rounded-lg bg-accent px-4 text-on-accent">
                Open desk
              </Link>
            ) : (
              <>
                <Link to="/login" className="inline-flex h-11 items-center text-accent">
                  Sign in
                </Link>
                <Link to="/signup" className="inline-flex h-11 items-center rounded-lg bg-accent px-4 text-on-accent">
                  Create account
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main id="top">
        <section className="mx-auto grid max-w-5xl gap-10 px-5 py-14 lg:grid-cols-[1.2fr_0.8fr] lg:py-20">
          <div>
            <p className="text-sm font-semibold text-accent">School and college desk</p>
            <h1 className="mt-3 font-display text-5xl leading-tight text-ink">The school day, on one desk.</h1>
            <p className="mt-4 text-lg text-ink">शाळा आणि कॉलेजसाठी रोजचं काम एका ठिकाणी.</p>
            <p className="mt-4 max-w-xl text-pretty text-muted">
              Admissions, students, attendance, exams and fees for one institution. Clerks stay on the keyboard. Principals see who is in and what is still due.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {user ? (
                <Link to="/desk" className="inline-flex h-11 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent">
                  Continue to the desk
                </Link>
              ) : (
                <>
                  <Link to="/signup" className="inline-flex h-11 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent">
                    Create your school
                  </Link>
                  <Link to="/login" className="inline-flex h-11 items-center rounded-lg border border-line bg-card px-4 text-sm font-semibold text-ink">
                    I already have an account
                  </Link>
                </>
              )}
            </div>
          </div>
          <ol className="divide-y divide-line self-end border-y border-line">
            {START.map((step) => (
              <li key={step.n} className="grid grid-cols-[2rem_1fr] gap-3 py-4">
                <span className="font-display text-2xl text-accent">{step.n}</span>
                <div>
                  <h2 className="font-semibold">{step.title}</h2>
                  <p className="text-sm text-muted">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="work" className="border-t border-line">
          <div className="mx-auto max-w-5xl px-5 py-14">
            <h2 className="font-display text-3xl">What the desk covers</h2>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {MODULES.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.title} className="rounded-card border border-line bg-card p-4">
                    <Icon className="text-accent" size={20} />
                    <h3 className="mt-3 font-semibold">{item.title}</h3>
                    <p className="mt-1 text-sm text-pretty text-muted">{item.body}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-5 py-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted">EduManage · staff desk for one institution</p>
          {user ? (
            <Link to="/desk" className="text-sm font-semibold text-accent">
              Open desk
            </Link>
          ) : (
            <Link to="/signup" className="text-sm font-semibold text-accent">
              Start with an account
            </Link>
          )}
        </div>
      </footer>
    </div>
  );
}
