import { createFileRoute, Navigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { createInstitution } from "@/lib/erp/api";
import { useDesk } from "@/lib/erp/use-desk";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { Button, Field, control } from "@/components/kit";
import { SearchSelect } from "@/components/search-select";
import { INDIAN_BOARDS } from "@/lib/erp/boards";

export const Route = createFileRoute("/_app/onboard")({ component: Onboard });

const STEPS = ["School", "Year", "You", "Confirm"] as const;

type Form = {
  name: string;
  type: "School" | "Junior" | "Senior";
  regCode: string;
  board: string;
  address: string;
  phone: string;
  yearName: string;
  className: string;
  division: string;
  adminName: string;
};

function Onboard() {
  const desk = useDesk();
  const { user } = useCurrentUserState();
  const router = useRouter();
  const qc = useQueryClient();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [form, setForm] = useState<Form>({
    name: "",
    type: "School",
    regCode: "",
    board: "",
    address: "",
    phone: "",
    yearName: "2026-27",
    className: "",
    division: "A",
    adminName: "",
  });

  useEffect(() => {
    const name = user?.displayName?.trim();
    if (!name) return;
    setForm((f) => (f.adminName ? f : { ...f, adminName: name }));
  }, [user?.displayName]);

  if (desk.isPending) return <p className="text-muted">Checking your school…</p>;
  if (desk.data?.active) return <Navigate to="/desk" />;

  function set<K extends keyof Form>(key: K, value: Form[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function next() {
    const problem = validate(step, form);
    if (problem) {
      setError(problem);
      return;
    }
    setError("");
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  async function save() {
    const problem = validate(2, form);
    if (problem) {
      setError(problem);
      setStep(2);
      return;
    }
    setPending(true);
    setError("");
    try {
      const res = await createInstitution({ data: form });
      localStorage.setItem("edumanage.institution", res.institutionId);
      await qc.invalidateQueries({ queryKey: ["desk"] });
      toast.success("The desk is ready.");
      await router.navigate({ to: "/desk" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the institution.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <p className="text-sm font-semibold text-accent">Set up · {STEPS[step]}</p>
      <h1 className="mt-1 font-display text-4xl">Open the institution</h1>
      <ol className="mt-5 flex gap-2">
        {STEPS.map((label, i) => (
          <li key={label} className="flex-1">
            <div className={`h-1 rounded-full ${i <= step ? "bg-accent" : "bg-line"}`} />
            <p className={`mt-2 text-xs font-semibold ${i === step ? "text-ink" : "text-muted"}`}>{label}</p>
          </li>
        ))}
      </ol>

      <div className="mt-6 space-y-4">
        {step === 0 ? (
          <>
            <Field label="Institution name">
              <input className={control} value={form.name} onChange={(e) => set("name", e.target.value)} required />
            </Field>
            <Field label="Type">
              <SearchSelect
                value={form.type}
                onChange={(value) => set("type", value as Form["type"])}
                options={[
                  { value: "School", label: "School" },
                  { value: "Junior", label: "Junior college" },
                  { value: "Senior", label: "Senior college" },
                ]}
              />
            </Field>
            <Field label="Board or university">
              <SearchSelect
                value={form.board}
                onChange={(value) => set("board", value)}
                options={INDIAN_BOARDS}
                placeholder="Type CBSE, MSBSHSE, Maharashtra…"
              />
            </Field>
            <Field label="UDISE or college code">
              <input className={control} value={form.regCode} onChange={(e) => set("regCode", e.target.value)} />
            </Field>
            <Field label="Office mobile">
              <input
                className={control}
                inputMode="numeric"
                autoComplete="tel"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value.replace(/\D/g, "").slice(0, 10))}
                placeholder="10 digits"
              />
            </Field>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium">Address</span>
              <textarea className={`${control} h-24 py-2`} value={form.address} onChange={(e) => set("address", e.target.value)} />
            </label>
          </>
        ) : null}

        {step === 1 ? (
          <>
            <Field label="Academic year">
              <input className={control} value={form.yearName} onChange={(e) => set("yearName", e.target.value)} />
            </Field>
            <Field label="First class">
              <input className={control} value={form.className} onChange={(e) => set("className", e.target.value)} placeholder="1, 5, FYJC…" />
            </Field>
            <Field label="Division">
              <input className={control} value={form.division} onChange={(e) => set("division", e.target.value)} />
            </Field>
            <p className="text-sm text-muted">More classes can be added from Institution after the desk opens.</p>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <Field label="Your name on the staff list">
              <input className={control} value={form.adminName} onChange={(e) => set("adminName", e.target.value)} />
            </Field>
            <p className="text-sm text-muted">You are the admin. Teachers and clerks are added later from People.</p>
          </>
        ) : null}

        {step === 3 ? (
          <dl className="divide-y divide-line rounded-card border border-line bg-card">
            <Row k="Institution" v={`${form.name} · ${form.type}`} />
            <Row k="Board" v={form.board} />
            <Row k="Mobile" v={form.phone} />
            <Row k="Year" v={form.yearName} />
            <Row k="Class" v={`${form.className} ${form.division}`} />
            <Row k="Admin" v={form.adminName} />
          </dl>
        ) : null}

        {error ? <p className="text-sm font-semibold text-ink">{error}</p> : null}

        <div className="flex gap-2">
          {step > 0 ? (
            <Button
              tone="ghost"
              onClick={() => {
                setError("");
                setStep((s) => s - 1);
              }}
            >
              Back
            </Button>
          ) : null}
          {step < 3 ? (
            <Button onClick={next}>Continue</Button>
          ) : (
            <Button onClick={save} disabled={pending}>
              {pending ? "Saving…" : "Open the desk"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 px-4 py-3 text-sm">
      <dt className="text-muted">{k}</dt>
      <dd className="text-right font-semibold">{v}</dd>
    </div>
  );
}

function validate(step: number, form: Form) {
  if (step === 0) {
    if (form.name.trim().length < 2) return "Institution name needs at least 2 characters.";
    if (!form.board.trim()) return "Choose the board or university.";
    if (!/^\d{10}$/.test(form.phone)) return "Office mobile must be 10 digits.";
    if (form.address.trim().length < 4) return "Address needs at least 4 characters.";
  }
  if (step === 1) {
    if (form.yearName.trim().length < 4) return "Academic year looks too short.";
    if (!form.className.trim()) return "Enter the first class.";
    if (!form.division.trim()) return "Enter a division.";
  }
  if (step === 2 && form.adminName.trim().length < 2) return "Enter your name.";
  return "";
}
