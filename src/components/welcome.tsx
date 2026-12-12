import { useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { authClient, GROK_PROVIDERS, signIn } from "@/lib/auth/client";
import { Button, Field, control } from "@/components/kit";

const MODULES = [
  {
    title: "Institution",
    body: "One school or college, its academic year, classes and divisions.",
  },
  {
    title: "Admission",
    body: "An enquiry becomes a student. Nothing is typed twice.",
  },
  {
    title: "Students",
    body: "GR number, roll, guardians. Aadhaar is stored as the last four digits only.",
  },
  {
    title: "Attendance",
    body: "Everyone starts present. Press P, A or L, then save the period.",
  },
  {
    title: "Exams",
    body: "A mark cannot pass the maximum. The pass mark is on the paper.",
  },
  {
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
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
          <a href="#top" className="font-display text-xl tracking-tight text-ink">
            EduManage
          </a>
          <nav className="flex items-center gap-5 text-sm font-semibold">
            <a href="#work" className="hidden text-muted sm:inline">
              What it covers
            </a>
            <Link to="/desk" className="inline-flex h-11 items-center text-accent">
              Open desk
            </Link>
          </nav>
        </div>
      </header>

      <main id="top" className="mx-auto grid max-w-5xl items-start gap-12 px-5 py-14 lg:grid-cols-2 lg:py-20">
        <div>
          <p className="text-sm font-semibold text-accent">School and college</p>
          <h1 className="mt-3 font-display text-5xl leading-tight text-ink">
            The school day, on one desk.
          </h1>
          <p className="mt-4 text-lg text-ink">शाळा आणि कॉलेजसाठी रोजचं काम एका ठिकाणी.</p>
          <p className="mt-4 max-w-md text-pretty text-muted">
            Admissions, students, attendance, exams and fees for one institution. Clerks stay on the keyboard. Principals see who is in and what is still due.
          </p>
          <ul id="work" className="mt-10 divide-y divide-line border-y border-line">
            {MODULES.map((item) => (
              <li key={item.title} className="grid gap-1 py-4 sm:grid-cols-[9rem_1fr] sm:gap-6">
                <h2 className="font-semibold text-ink">{item.title}</h2>
                <p className="text-sm text-pretty text-muted">{item.body}</p>
              </li>
            ))}
          </ul>
        </div>
        <SignCard />
      </main>

      <footer className="border-t border-line">
        <p className="mx-auto max-w-5xl px-5 py-6 text-sm text-muted">
          EduManage · staff desk for one institution
        </p>
      </footer>
    </div>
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
        ? await authClient.signUp.email({ email, password, name, callbackURL: "/desk" })
        : await authClient.signIn.email({ email, password, callbackURL: "/desk" });
    setPending(false);
    if (result.error) {
      setError(result.error.message ?? "Could not sign in.");
      return;
    }
    await router.navigate({ to: "/desk" });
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
            onClick={() => signIn(p.providerId, { callbackURL: "/desk" })}
          >
            Continue with {p.label}
          </button>
        ))}
      </div>
    </form>
  );
}
