import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import {
  Building2,
  CalendarCheck,
  ClipboardList,
  GraduationCap,
  IndianRupee,
  UserPlus,
} from "lucide-react";
import { authClient, GROK_PROVIDERS, signIn } from "@/lib/auth/client";
import { Button, Field, control } from "@/components/kit";

const MODULES = [
  {
    icon: Building2,
    title: "Institution",
    body: "One school or college, its academic year, classes and divisions.",
  },
  {
    icon: UserPlus,
    title: "Admission",
    body: "An enquiry becomes a student. Nothing is typed twice.",
  },
  {
    icon: GraduationCap,
    title: "Students",
    body: "GR number, roll, guardians. Aadhaar is stored as the last four digits only.",
  },
  {
    icon: CalendarCheck,
    title: "Attendance",
    body: "Everyone starts present. Press P, A or L, then save the period.",
  },
  {
    icon: ClipboardList,
    title: "Exams",
    body: "A mark cannot pass the maximum. The pass mark is on the paper.",
  },
  {
    icon: IndianRupee,
    title: "Fees",
    body: "Structure, due, receipt. What is still unpaid stays on the desk.",
  },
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
  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-10 border-b border-line bg-paper">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <a href="#top" className="font-display text-2xl text-ink">
            EduManage
          </a>
          <nav className="flex items-center gap-4 text-sm font-semibold">
            <a href="#modules" className="hidden text-muted sm:inline">
              Modules
            </a>
            <a href="#day" className="hidden text-muted sm:inline">
              A school morning
            </a>
            <a
              href="#enter"
              className="inline-flex h-11 items-center rounded-lg bg-accent px-4 text-on-accent"
            >
              Sign in
            </a>
          </nav>
        </div>
      </header>

      <main id="top">
        <section className="mx-auto grid max-w-6xl items-start gap-10 px-4 py-12 lg:grid-cols-[1.1fr_0.9fr] lg:py-16">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-accent">
              School and college desk
            </p>
            <h1 className="mt-3 max-w-xl font-display text-5xl text-ink sm:text-6xl">
              The register, without the register.
            </h1>
            <p className="mt-3 text-lg text-ink">शाळा आणि कॉलेजसाठी रोजचं काम एका ठिकाणी.</p>
            <p className="mt-4 max-w-lg text-pretty text-muted">
              Admissions, students, attendance, exams and fees for one institution at a time.
              Clerks stay on the keyboard. Principals see who is in, who is absent, and what is still due.
            </p>
            <dl className="mt-8 grid grid-cols-3 gap-3">
              <Stat k="Phase 1" v="6 desks" />
              <Stat k="Roles" v="5" />
              <Stat k="Aadhaar" v="Last 4" />
            </dl>
          </div>
          <SignCard />
        </section>

        <section id="modules" className="border-t border-line">
          <div className="mx-auto max-w-6xl px-4 py-14">
            <h2 className="font-display text-3xl">What the desk covers</h2>
            <p className="mt-2 max-w-xl text-pretty text-muted">
              Not a portal for parents yet. This is the staff side: the work that used to live in five different books.
            </p>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {MODULES.map((item) => (
                <li key={item.title} className="rounded-card border border-line bg-card p-4">
                  <item.icon className="text-accent" size={22} aria-hidden />
                  <h3 className="mt-3 font-display text-xl">{item.title}</h3>
                  <p className="mt-1 text-sm text-pretty text-muted">{item.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="day" className="bg-nav text-paper">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 md:grid-cols-[0.8fr_1.2fr]">
            <div>
              <h2 className="font-display text-3xl">A school morning</h2>
              <p className="mt-2 text-pretty text-nav-muted">
                The same order the office already knows. The software does not invent a new ritual.
              </p>
            </div>
            <ol className="space-y-5">
              <Step n="1" title="Open the institution">
                Year, classes, divisions, and who is allowed to see fees.
              </Step>
              <Step n="2" title="Mark the period">
                The sheet opens with everyone present. Change only the absentees and latecomers.
              </Step>
              <Step n="3" title="Take the fee">
                The due is already there. A receipt number is the record, not a handwritten slip.
              </Step>
            </ol>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-3 px-4 py-14 md:grid-cols-2">
          <article className="rounded-card border border-line bg-card p-5">
            <h2 className="font-display text-2xl">Schools</h2>
            <p className="mt-2 text-pretty text-muted">
              One clerk, a principal, and class teachers. GR numbers stay unique. Roll numbers stay inside the division.
            </p>
          </article>
          <article className="rounded-card border border-line bg-card p-5">
            <h2 className="font-display text-2xl">Junior colleges</h2>
            <p className="mt-2 text-pretty text-muted">
              The same desk: divisions instead of sections, exams with a pass mark, fees that do not disappear after the first term.
            </p>
          </article>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p className="font-display text-xl text-ink">EduManage</p>
          <p>Staff desk for one institution. Parent portal comes later.</p>
        </div>
      </footer>
    </div>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-card border border-line bg-card px-3 py-3">
      <dt className="text-sm text-muted">{k}</dt>
      <dd className="font-display text-2xl">{v}</dd>
    </div>
  );
}

function Step({ n, title, children }: { n: string; title: string; children: string }) {
  return (
    <li className="grid grid-cols-[2.5rem_1fr] gap-3">
      <span className="grid h-10 w-10 place-items-center rounded-full border border-nav-muted font-display text-lg text-paper">
        {n}
      </span>
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-sm text-pretty text-nav-muted">{children}</p>
      </div>
    </li>
  );
}

function SignCard() {
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("up");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setPending(true);
    const result =
      mode === "up"
        ? await authClient.signUp.email({ email, password, name, callbackURL: "/" })
        : await authClient.signIn.email({ email, password, callbackURL: "/" });
    setPending(false);
    if (result.error) {
      setError(result.error.message ?? "Could not sign in.");
      return;
    }
    await router.navigate({ to: "/" });
  }

  return (
    <form id="enter" onSubmit={submit} className="space-y-3 rounded-card border border-line bg-card p-5">
      <h2 className="font-display text-2xl">{mode === "in" ? "Sign in" : "Open your institution"}</h2>
      <p className="text-sm text-muted">
        {mode === "in"
          ? "Staff who already have an account."
          : "The first account becomes the admin. The institution is created next."}
      </p>
      {mode === "up" ? (
        <Field label="Full name">
          <input className={control} value={name} onChange={(e) => setName(e.target.value)} required />
        </Field>
      ) : null}
      <Field label="Email">
        <input className={control} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </Field>
      <Field label="Password">
        <input
          className={control}
          type="password"
          autoComplete={mode === "up" ? "new-password" : "current-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
        />
      </Field>
      {error ? <p className="text-sm text-ink">{error}</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Please wait…" : mode === "in" ? "Sign in" : "Create account"}
      </Button>
      <button
        type="button"
        className="block h-11 text-sm font-semibold text-accent"
        onClick={() => setMode(mode === "in" ? "up" : "in")}
      >
        {mode === "in" ? "Need an account? Create one" : "Already have an account? Sign in"}
      </button>
      <div className="flex flex-col gap-2 border-t border-line pt-3">
        {GROK_PROVIDERS.map((p) => (
          <button
            key={p.providerId}
            type="button"
            className="block h-11 w-full rounded-lg border border-line bg-paper text-sm font-semibold"
            onClick={() => signIn(p.providerId, { callbackURL: "/" })}
          >
            Continue with {p.label}
          </button>
        ))}
      </div>
    </form>
  );
}
