import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { authClient, GROK_PROVIDERS, signIn } from "@/lib/auth/client";
import { Button, Field, control } from "@/components/kit";

export function AuthScreen({
  title,
  lede,
  children,
}: {
  title: string;
  lede: string;
  children: ReactNode;
}) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="hidden flex-col justify-between bg-nav p-10 text-paper lg:flex">
        <Link to="/" className="font-display text-3xl">
          EduManage
        </Link>
        <div className="max-w-md">
          <p className="font-display text-5xl leading-tight">The school day, on one desk.</p>
          <p className="mt-4 text-nav-muted">
            One account for the clerk, the teacher and the principal. The institution is created right after sign-up.
          </p>
        </div>
        <p className="text-sm text-nav-muted">Staff only. Parents and students are not signed in here.</p>
      </section>
      <section className="flex flex-col bg-paper px-5 py-8">
        <Link to="/" className="font-display text-2xl text-ink lg:hidden">
          EduManage
        </Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-8">
          <h1 className="font-display text-4xl text-ink">{title}</h1>
          <p className="mt-2 text-sm text-pretty text-muted">{lede}</p>
          <div className="mt-6">{children}</div>
        </div>
      </section>
    </main>
  );
}

export function EmailAuthForm({ mode }: { mode: "in" | "up" }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setPending(true);
    try {
      const result =
        mode === "up"
          ? await authClient.signUp.email({ email, password, name, callbackURL: "/desk" })
          : await authClient.signIn.email({ email, password, callbackURL: "/desk" });
      if (result.error) {
        const raw = result.error.message ?? "";
        setError(
          raw.toLowerCase().includes("invalid email or password")
            ? "No account for this email, or the password is wrong. Create an account first — signing in does not create one."
            : raw || (mode === "up" ? "Could not create the account." : "Could not sign in."),
        );
        setPending(false);
        return;
      }
      window.location.assign("/desk");
    } catch {
      setError(mode === "up" ? "Could not create the account." : "Could not sign in.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      {mode === "up" ? (
        <Field label="Full name">
          <input className={control} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
        </Field>
      ) : null}
      <Field label="Email">
        <input
          className={control}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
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
      {error ? <p className="text-sm font-semibold text-ink">{error}</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Please wait…" : mode === "up" ? "Create account" : "Sign in"}
      </Button>
      <p className="text-sm text-muted">
        {mode === "up" ? (
          <>
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-accent">
              Sign in
            </Link>
          </>
        ) : (
          <>
            New school?{" "}
            <Link to="/signup" className="font-semibold text-accent">
              Create an account
            </Link>
          </>
        )}
      </p>
      <div className="flex flex-col gap-2 border-t border-line pt-3">
        {GROK_PROVIDERS.map((p) => (
          <button
            key={p.providerId}
            type="button"
            className="h-11 w-full rounded-lg border border-line bg-card text-sm font-semibold text-ink"
            onClick={() => signIn(p.providerId, { callbackURL: "/desk" })}
          >
            Continue with {p.label}
          </button>
        ))}
      </div>
    </form>
  );
}
