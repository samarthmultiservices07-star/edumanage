import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { addBranch, addClassDivision } from "@/lib/erp/api";
import { institutionIdOf, useDesk } from "@/lib/erp/use-desk";
import { Button, Card, Empty, Field, control } from "@/components/kit";

export const Route = createFileRoute("/_app/institution")({ component: InstitutionPage });

function InstitutionPage() {
  const desk = useDesk();
  const qc = useQueryClient();
  const id = institutionIdOf(desk.data);
  const [tab, setTab] = useState<"profile" | "branches" | "year" | "classes">("classes");
  const [className, setClassName] = useState("");
  const [division, setDivision] = useState("A");
  const [branch, setBranch] = useState("");
  const structure = desk.data?.structure;

  async function saveClass(e: React.FormEvent) {
    e.preventDefault();
    if (!id) return;
    try {
      await addClassDivision({ data: { institutionId: id, className, division } });
      setClassName("");
      await qc.invalidateQueries({ queryKey: ["desk"] });
      toast.success("Class saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save.");
    }
  }

  async function saveBranch(e: React.FormEvent) {
    e.preventDefault();
    if (!id) return;
    try {
      await addBranch({ data: { institutionId: id, name: branch, phone: "" } });
      setBranch("");
      await qc.invalidateQueries({ queryKey: ["desk"] });
      toast.success("Branch saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save.");
    }
  }

  if (!structure || !desk.data?.active) {
    return <Empty title="Set up the institution first" body="The dashboard has the first form." />;
  }

  const tabs = [
    ["profile", "Profile"],
    ["branches", "Branches"],
    ["year", "Academic year"],
    ["classes", "Classes"],
  ] as const;

  return (
    <div>
      <h1 className="font-display text-4xl">Institution</h1>
      <div className="mt-4 flex gap-2 overflow-x-auto">
        {tabs.map(([key, label], i) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`h-11 shrink-0 rounded-lg px-3 text-sm font-semibold ${tab === key ? "bg-accent text-on-accent" : "bg-card text-ink"}`}
          >
            {label}
            <span className="ml-2 text-xs opacity-70">Alt+{i + 1}</span>
          </button>
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[16rem_1fr]">
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Tree</p>
          <ul className="mt-2 space-y-2 text-sm">
            {structure.classes.map((c) => (
              <li key={c.id}>
                <p className="font-semibold">{c.class_name}</p>
                <p className="text-muted">
                  {structure.divisions.filter((d) => d.class_id === c.id).map((d) => d.division).join(", ") || "No division"}
                </p>
              </li>
            ))}
          </ul>
        </Card>
        {tab === "profile" ? (
          <Card>
            <dl className="grid gap-3 text-sm md:grid-cols-2">
              <div><dt className="text-muted">Name</dt><dd>{structure.profile.name}</dd></div>
              <div><dt className="text-muted">Type</dt><dd>{structure.profile.type}</dd></div>
              <div><dt className="text-muted">Board</dt><dd>{structure.profile.board}</dd></div>
              <div><dt className="text-muted">Code</dt><dd>{structure.profile.reg_code || "—"}</dd></div>
              <div><dt className="text-muted">Mobile</dt><dd className="tabular-nums">{structure.profile.phone}</dd></div>
              <div className="md:col-span-2"><dt className="text-muted">Address</dt><dd>{structure.profile.address}</dd></div>
            </dl>
          </Card>
        ) : null}
        {tab === "year" ? (
          <Card>
            <ul className="space-y-2 text-sm">
              {structure.years.map((y) => (
                <li key={y.id} className="flex justify-between">
                  <span>{y.year_name}</span>
                  {y.is_current ? <span className="font-semibold text-accent">Current</span> : null}
                </li>
              ))}
            </ul>
          </Card>
        ) : null}
        {tab === "branches" ? (
          <Card>
            <ul className="mb-4 space-y-2 text-sm">
              {structure.branches.map((b) => (
                <li key={b.id}>{b.name}</li>
              ))}
            </ul>
            <form onSubmit={saveBranch} className="flex flex-col gap-3 sm:flex-row">
              <input className={`${control} flex-1`} placeholder="Branch name" value={branch} onChange={(e) => setBranch(e.target.value)} required />
              <Button type="submit">Add branch</Button>
            </form>
          </Card>
        ) : null}
        {tab === "classes" ? (
          <Card>
            <form onSubmit={saveClass} className="grid gap-3 md:grid-cols-2">
              <Field label="Class"><input className={control} value={className} onChange={(e) => setClassName(e.target.value)} required /></Field>
              <Field label="Division"><input className={control} value={division} onChange={(e) => setDivision(e.target.value)} required /></Field>
              <Button type="submit">Save class</Button>
            </form>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
