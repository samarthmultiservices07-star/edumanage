import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { listStudents, saveStudent } from "@/lib/erp/api";
import { institutionIdOf, useDesk } from "@/lib/erp/use-desk";
import { Button, Card, Empty, Field, control } from "@/components/kit";
import { SearchSelect } from "@/components/search-select";

export const Route = createFileRoute("/_app/students")({ component: StudentsPage });

type Student = {
  id: string;
  gr_no: string;
  full_name: string;
  gender: "Female" | "Male" | "Other";
  dob: string;
  aadhaar_last4: string;
  pen_no: string;
  apaar_id: string;
  division_id: string;
  roll_no: number | null;
  guardian_name: string;
  guardian_phone: string;
  division: string;
  class_name: string;
};

function StudentsPage() {
  const desk = useDesk();
  const id = institutionIdOf(desk.data);
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Student | "new" | null>(null);
  const rows = useQuery({
    queryKey: ["students", id],
    enabled: Boolean(id),
    queryFn: () => listStudents({ data: { institutionId: id! } }),
  });
  useEffect(() => {
    const onNew = () => setEditing("new");
    const onSearch = (e: Event) => setQ(String((e as CustomEvent).detail ?? ""));
    window.addEventListener("erp:new", onNew);
    window.addEventListener("erp:search", onSearch);
    return () => {
      window.removeEventListener("erp:new", onNew);
      window.removeEventListener("erp:search", onSearch);
    };
  }, []);
  if (!id) return <Empty title="No institution" body="Create the institution from the dashboard." />;
  const list = ((rows.data ?? []) as Student[]).filter((s) => {
    const hay = `${s.full_name} ${s.gr_no} ${s.guardian_phone}`.toLowerCase();
    return hay.includes(q.toLowerCase());
  });
  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <h1 className="font-display text-4xl">Students</h1>
        <Button onClick={() => setEditing("new")}>New student</Button>
      </div>
      {editing ? (
        <StudentForm
          institutionId={id}
          divisions={desk.data?.structure?.divisions ?? []}
          student={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await qc.invalidateQueries({ queryKey: ["students", id] });
            await qc.invalidateQueries({ queryKey: ["desk"] });
          }}
        />
      ) : null}
      <Card>
        {list.length === 0 ? <p className="text-sm text-muted">No students match. Alt+N adds one. Only the last 4 digits of Aadhaar are stored.</p> : (
          <table className="w-full text-left text-sm">
            <thead className="text-muted"><tr><th className="py-2">GR</th><th>Name</th><th>Class</th><th>Mobile</th></tr></thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.id} className="border-t border-line">
                  <td className="py-2 tabular-nums">{s.gr_no}</td>
                  <td>
                    <button type="button" className="font-semibold" onClick={() => setEditing(s)}>{s.full_name}</button>
                  </td>
                  <td>{s.class_name} {s.division}</td>
                  <td className="tabular-nums">{s.guardian_phone}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

function StudentForm({
  institutionId,
  divisions,
  student,
  onClose,
  onSaved,
}: {
  institutionId: string;
  divisions: { id: string; class_name: string; division: string }[];
  student: Student | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState({
    grNo: student?.gr_no ?? "",
    fullName: student?.full_name ?? "",
    gender: student?.gender ?? "Female",
    dob: student?.dob ?? "",
    aadhaarLast4: student?.aadhaar_last4 ?? "",
    penNo: student?.pen_no ?? "",
    apaarId: student?.apaar_id ?? "",
    divisionId: student?.division_id ?? divisions[0]?.id ?? "",
    rollNo: student?.roll_no ? String(student.roll_no) : "",
    guardianName: student?.guardian_name ?? "",
    guardianPhone: student?.guardian_phone ?? "",
  });
  useEffect(() => {
    const cancel = () => onClose();
    window.addEventListener("erp:cancel", cancel);
    return () => window.removeEventListener("erp:cancel", cancel);
  }, [onClose]);
  return (
    <form
      className="grid gap-3 rounded-card border border-line bg-card p-4 md:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await saveStudent({
            data: {
              institutionId,
              id: student?.id,
              ...form,
              gender: form.gender as "Female",
              rollNo: form.rollNo ? Number(form.rollNo) : null,
            },
          });
          toast.success("Student saved.");
          await onSaved();
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Could not save.");
        }
      }}
    >
      <Field label="GR number"><input className={control} required value={form.grNo} onChange={(e) => setForm({ ...form, grNo: e.target.value })} /></Field>
      <Field label="Full name"><input className={control} required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></Field>
      <Field label="Gender">
        <SearchSelect
          value={form.gender}
          onChange={(value) => setForm({ ...form, gender: value as "Female" })}
          options={["Female", "Male", "Other"].map((value) => ({ value, label: value }))}
        />
      </Field>
      <Field label="Date of birth"><input className={control} type="date" required value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} /></Field>
      <Field label="Aadhaar last 4"><input className={control} maxLength={4} value={form.aadhaarLast4} onChange={(e) => setForm({ ...form, aadhaarLast4: e.target.value })} /></Field>
      <Field label="Division">
        <SearchSelect
          value={form.divisionId}
          onChange={(value) => setForm({ ...form, divisionId: value })}
          options={divisions.map((d) => ({ value: d.id, label: `${d.class_name} ${d.division}` }))}
          placeholder="Division"
        />
      </Field>
      <Field label="Roll number"><input className={control} value={form.rollNo} onChange={(e) => setForm({ ...form, rollNo: e.target.value })} /></Field>
      <Field label="PEN / APAAR"><input className={control} value={form.penNo} placeholder="PEN" onChange={(e) => setForm({ ...form, penNo: e.target.value })} /></Field>
      <Field label="Guardian name"><input className={control} required value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} /></Field>
      <Field label="Guardian mobile"><input className={control} required value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} /></Field>
      <div className="flex gap-2 md:col-span-2">
        <Button type="submit">Save</Button>
        <Button tone="ghost" onClick={onClose}>Cancel</Button>
      </div>
    </form>
  );
}
