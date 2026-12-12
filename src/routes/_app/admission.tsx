import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { listAdmissions, saveAdmission } from "@/lib/erp/api";
import { institutionIdOf, useDesk } from "@/lib/erp/use-desk";
import { Button, Card, Empty, Field, control } from "@/components/kit";
import { SearchSelect } from "@/components/search-select";

export const Route = createFileRoute("/_app/admission")({ component: AdmissionPage });

function AdmissionPage() {
  const desk = useDesk();
  const id = institutionIdOf(desk.data);
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const rows = useQuery({
    queryKey: ["admissions", id],
    enabled: Boolean(id),
    queryFn: () => listAdmissions({ data: { institutionId: id! } }),
  });
  useEffect(() => {
    const fn = () => setOpen(true);
    window.addEventListener("erp:new", fn);
    return () => window.removeEventListener("erp:new", fn);
  }, []);
  if (!id) return <Empty title="No institution" body="Create the institution from the dashboard." />;
  const list = rows.data ?? [];
  const count = (status: string) => list.filter((r) => r.status === status).length;
  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <h1 className="font-display text-4xl">Admission</h1>
        <Button onClick={() => setOpen(true)}>New enquiry</Button>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {["Applied", "Verification", "Provisional", "Confirmed"].map((s) => (
          <Card key={s}><p className="text-sm text-muted">{s}</p><p className="font-display text-3xl tabular-nums">{count(s)}</p></Card>
        ))}
      </div>
      {open ? (
        <AdmissionForm
          institutionId={id}
          classes={desk.data?.structure?.classes ?? []}
          onClose={() => setOpen(false)}
          onSaved={async () => {
            setOpen(false);
            await qc.invalidateQueries({ queryKey: ["admissions", id] });
            await qc.invalidateQueries({ queryKey: ["desk"] });
          }}
        />
      ) : null}
      <Card>
        {list.length === 0 ? <p className="text-sm text-muted">No applications yet. Alt+N starts one.</p> : (
          <table className="w-full text-left text-sm">
            <thead className="text-muted"><tr><th className="py-2">Name</th><th>Class</th><th>Mobile</th><th>Type</th><th>Status</th></tr></thead>
            <tbody>
              {list.map((r) => (
                <tr key={String(r.id)} className="border-t border-line">
                  <td className="py-2">{String(r.applicant_name)}</td>
                  <td>{String(r.class_name)}</td>
                  <td className="tabular-nums">{String(r.guardian_phone)}</td>
                  <td>{String(r.admission_type)}</td>
                  <td>{String(r.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

function AdmissionForm({
  institutionId,
  classes,
  onClose,
  onSaved,
}: {
  institutionId: string;
  classes: { id: string; class_name: string }[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState({
    applicantName: "",
    dob: "",
    classId: classes[0]?.id ?? "",
    guardianPhone: "",
    admissionType: "New" as "New" | "Transfer" | "RTE",
    category: "",
    previousSchool: "",
    tcStatus: "" as "" | "Received" | "Pending",
    status: "Applied" as "Applied" | "Verification" | "Provisional" | "Confirmed",
  });
  return (
    <form
      className="grid gap-3 rounded-card border border-line bg-card p-4 md:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await saveAdmission({ data: { institutionId, ...form } });
          toast.success("Application saved.");
          await onSaved();
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Could not save.");
        }
      }}
    >
      <Field label="Student name"><input className={control} required value={form.applicantName} onChange={(e) => setForm({ ...form, applicantName: e.target.value })} /></Field>
      <Field label="Date of birth"><input className={control} type="date" required value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} /></Field>
      <Field label="Class">
        <SearchSelect
          value={form.classId}
          onChange={(value) => setForm({ ...form, classId: value })}
          options={classes.map((c) => ({ value: c.id, label: c.class_name }))}
          placeholder="Class"
        />
      </Field>
      <Field label="Guardian mobile"><input className={control} required value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} /></Field>
      <Field label="Admission type">
        <SearchSelect
          value={form.admissionType}
          onChange={(value) => setForm({ ...form, admissionType: value as "New" })}
          options={["New", "Transfer", "RTE"].map((value) => ({ value, label: value }))}
        />
      </Field>
      <Field label="Status">
        <SearchSelect
          value={form.status}
          onChange={(value) => setForm({ ...form, status: value as "Applied" })}
          options={["Applied", "Verification", "Provisional", "Confirmed"].map((value) => ({ value, label: value }))}
        />
      </Field>
      <Field label="Previous school"><input className={control} value={form.previousSchool} onChange={(e) => setForm({ ...form, previousSchool: e.target.value })} /></Field>
      <Field label="TC">
        <SearchSelect
          value={form.tcStatus}
          onChange={(value) => setForm({ ...form, tcStatus: value as "" })}
          options={[
            { value: "", label: "—" },
            { value: "Received", label: "Received" },
            { value: "Pending", label: "Pending" },
          ]}
        />
      </Field>
      <div className="flex gap-2 md:col-span-2">
        <Button type="submit">Save</Button>
        <Button tone="ghost" onClick={onClose}>Cancel</Button>
      </div>
    </form>
  );
}
