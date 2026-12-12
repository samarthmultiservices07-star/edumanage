import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { createInstitution } from "@/lib/erp/api";
import { useDesk } from "@/lib/erp/use-desk";
import { Button, Card, Field, control } from "@/components/kit";

export const Route = createFileRoute("/_app/desk")({ component: Dashboard });

function Dashboard() {
  const desk = useDesk();
  const stats = desk.data?.stats;
  const active = desk.data?.active;
  if (desk.isPending) return <p className="text-muted">Loading the desk…</p>;
  if (!active) return <Setup />;
  const marked = stats?.markedToday ?? 0;
  const rate = marked ? Math.round(((stats?.presentToday ?? 0) / marked) * 100) : 0;
  return (
    <div className="space-y-5">
      <header>
        <p className="text-sm text-muted">{active.role}</p>
        <h1 className="font-display text-4xl">{active.institution_name}</h1>
      </header>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Students" value={String(stats?.students ?? 0)} />
        <Stat label="Today's attendance" value={marked ? `${rate}%` : "Not marked"} />
        <Stat label="Fees still due" value={`₹${stats?.feesDue ?? 0}`} />
        <Stat label="Collected today" value={`₹${stats?.collectedToday ?? 0}`} />
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <Card>
          <p className="text-sm text-muted">Open admissions</p>
          <p className="mt-1 font-display text-3xl tabular-nums">{stats?.pendingAdmissions ?? 0}</p>
          <Link to="/admission" className="mt-3 inline-block text-sm font-semibold text-accent">Review</Link>
        </Card>
        <Card>
          <p className="text-sm text-muted">Mark attendance</p>
          <p className="mt-2 text-sm text-pretty text-muted">Everyone starts present. Press A, P or L, then Ctrl+S.</p>
          <Link to="/attendance" className="mt-3 inline-block text-sm font-semibold text-accent">Open register</Link>
        </Card>
        <Card>
          <p className="text-sm text-muted">Collect fees</p>
          <p className="mt-2 text-sm text-pretty text-muted">Find a student, take the pending instalment, print the receipt number.</p>
          <Link to="/fees" className="mt-3 inline-block text-sm font-semibold text-accent">Open fees</Link>
        </Card>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 font-display text-3xl tabular-nums">{value}</p>
    </Card>
  );
}

function Setup() {
  const qc = useQueryClient();
  const [pending, setPending] = useState(false);
  const [form, setForm] = useState({
    name: "",
    type: "School" as "School" | "Junior" | "Senior",
    regCode: "",
    board: "",
    address: "",
    phone: "",
    yearName: "2026-27",
    className: "",
    division: "A",
    adminName: "",
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    try {
      const res = await createInstitution({ data: form });
      localStorage.setItem("edumanage.institution", res.institutionId);
      await qc.invalidateQueries({ queryKey: ["desk"] });
      toast.success("Institution is ready.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setPending(false);
    }
  }

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-4xl">Set up the institution</h1>
      <p className="mt-2 text-pretty text-muted">This becomes the school the rest of the desk hangs on. You will be the admin.</p>
      <form onSubmit={submit} className="mt-6 grid gap-4 md:grid-cols-2">
        <Field label="Institution name"><input className={control} required value={form.name} onChange={set("name")} /></Field>
        <Field label="Type">
          <select className={control} value={form.type} onChange={set("type")}>
            <option>School</option><option>Junior</option><option>Senior</option>
          </select>
        </Field>
        <Field label="Board / university"><input className={control} required value={form.board} onChange={set("board")} /></Field>
        <Field label="UDISE / college code"><input className={control} value={form.regCode} onChange={set("regCode")} /></Field>
        <Field label="Mobile"><input className={control} required inputMode="numeric" value={form.phone} onChange={set("phone")} /></Field>
        <Field label="Academic year"><input className={control} required value={form.yearName} onChange={set("yearName")} /></Field>
        <Field label="First class"><input className={control} required value={form.className} onChange={set("className")} /></Field>
        <Field label="Division"><input className={control} required value={form.division} onChange={set("division")} /></Field>
        <Field label="Your name"><input className={control} required value={form.adminName} onChange={set("adminName")} /></Field>
        <label className="md:col-span-2 flex flex-col gap-1 text-sm">
          <span className="font-medium">Address</span>
          <textarea className={`${control} h-24 py-2`} required value={form.address} onChange={set("address")} />
        </label>
        <div className="md:col-span-2 flex gap-2">
          <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save institution"}</Button>
        </div>
      </form>
    </div>
  );
}
