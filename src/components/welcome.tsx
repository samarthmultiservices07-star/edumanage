import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { authClient, GROK_PROVIDERS, signIn } from "@/lib/auth/client";
import { Button, Field, control } from "@/components/kit";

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
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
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
    <main className="grid min-h-screen place-items-center bg-paper p-6">
      <div className="grid w-full max-w-4xl gap-8 md:grid-cols-2">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-accent">EduManage</p>
          <h1 className="mt-2 font-display text-5xl text-ink">One desk for the school day.</h1>
          <p className="mt-4 max-w-md text-pretty text-muted">
            Admissions, students, attendance, exams and fees. Keyboard first on web, ready for the staff who live in the register.
          </p>
        </div>
        <form onSubmit={submit} className="space-y-3 rounded-card border border-line bg-card p-5">
          <h2 className="font-display text-2xl">{mode === "in" ? "Sign in" : "Create the admin account"}</h2>
          {mode === "up" ? (
            <Field label="Full name">
              <input className={control} value={name} onChange={(e) => setName(e.target.value)} required />
            </Field>
          ) : null}
          <Field label="Email">
            <input className={control} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Field>
          <Field label="Password">
            <input className={control} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
          </Field>
          {error ? <p className="text-sm text-ink">{error}</p> : null}
          <Button type="submit" disabled={pending}>{pending ? "Please wait…" : mode === "in" ? "Sign in" : "Create account"}</Button>
          <button
            type="button"
            className="block text-sm font-semibold text-accent"
            onClick={() => setMode(mode === "in" ? "up" : "in")}
          >
            {mode === "in" ? "Need an account? Create one" : "Already have an account? Sign in"}
          </button>
          <div className="flex flex-col gap-2 pt-2">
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
      </div>
    </main>
  );
}
