import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { listExams, marksSheet, saveExam, saveMarks } from "@/lib/erp/api";
import { institutionIdOf, useDesk } from "@/lib/erp/use-desk";
import { Button, Card, Empty, Field, control } from "@/components/kit";
import { SearchSelect } from "@/components/search-select";

export const Route = createFileRoute("/_app/exams")({ component: ExamsPage });

function ExamsPage() {
  const desk = useDesk();
  const id = institutionIdOf(desk.data);
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [examId, setExamId] = useState("");
  const exams = useQuery({
    queryKey: ["exams", id],
    enabled: Boolean(id),
    queryFn: () => listExams({ data: { institutionId: id! } }),
  });
  useEffect(() => {
    const fn = () => setOpen(true);
    window.addEventListener("erp:new", fn);
    return () => window.removeEventListener("erp:new", fn);
  }, []);
  if (!id) return <Empty title="No institution" body="Create the institution from the dashboard." />;
  const list = exams.data ?? [];
  const current = examId || String(list[0]?.id ?? "");
  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <h1 className="font-display text-4xl">Exams</h1>
        <Button onClick={() => setOpen(true)}>New exam</Button>
      </div>
      {open ? (
        <ExamForm
          institutionId={id}
          classes={desk.data?.structure?.classes ?? []}
          onClose={() => setOpen(false)}
          onSaved={async () => {
            setOpen(false);
            await qc.invalidateQueries({ queryKey: ["exams", id] });
          }}
        />
      ) : null}
      <div className="flex flex-wrap gap-2">
        {list.map((exam) => (
          <button key={String(exam.id)} type="button" onClick={() => setExamId(String(exam.id))} className={`h-11 rounded-lg px-3 text-sm ${current === exam.id ? "bg-accent text-on-accent" : "bg-card"}`}>
            {String(exam.name)} · {String(exam.subject_name)}
          </button>
        ))}
      </div>
      {current ? <Marks institutionId={id} examId={current} /> : <Empty title="No exam yet" body="Alt+N creates the first paper." />}
    </div>
  );
}

function ExamForm({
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
  const [name, setName] = useState("");
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [subjectName, setSubjectName] = useState("");
  const [examDate, setExamDate] = useState("");
  const [maxMarks, setMaxMarks] = useState("100");
  const [passMarks, setPassMarks] = useState("35");
  return (
    <form
      className="grid gap-3 rounded-card border border-line bg-card p-4 md:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await saveExam({
            data: { institutionId, name, classId, subjectName, examDate, maxMarks: Number(maxMarks), passMarks: Number(passMarks) },
          });
          toast.success("Exam saved.");
          await onSaved();
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Could not save.");
        }
      }}
    >
      <Field label="Exam name"><input className={control} required value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <Field label="Class">
        <SearchSelect
          value={classId}
          onChange={setClassId}
          options={classes.map((c) => ({ value: c.id, label: c.class_name }))}
          placeholder="Class"
        />
      </Field>
      <Field label="Subject"><input className={control} required value={subjectName} onChange={(e) => setSubjectName(e.target.value)} /></Field>
      <Field label="Date"><input className={control} type="date" required value={examDate} onChange={(e) => setExamDate(e.target.value)} /></Field>
      <Field label="Maximum"><input className={control} value={maxMarks} onChange={(e) => setMaxMarks(e.target.value)} /></Field>
      <Field label="Passing"><input className={control} value={passMarks} onChange={(e) => setPassMarks(e.target.value)} /></Field>
      <div className="flex gap-2 md:col-span-2"><Button type="submit">Save</Button><Button tone="ghost" onClick={onClose}>Cancel</Button></div>
    </form>
  );
}

function Marks({ institutionId, examId }: { institutionId: string; examId: string }) {
  const sheet = useQuery({
    queryKey: ["marks", examId],
    queryFn: () => marksSheet({ data: { institutionId, examId } }),
  });
  const [rows, setRows] = useState<{ studentId: string; fullName: string; marks: string; absent: boolean }[]>([]);
  useEffect(() => {
    const data = sheet.data?.rows as Array<Record<string, unknown>> | undefined;
    if (!data) return;
    setRows(data.map((r) => ({
      studentId: String(r.student_id),
      fullName: String(r.full_name),
      marks: r.marks_obtained == null ? "" : String(r.marks_obtained),
      absent: Boolean(r.is_absent),
    })));
  }, [sheet.data]);
  async function save() {
    try {
      await saveMarks({
        data: {
          institutionId,
          examId,
          rows: rows.map((r) => ({
            studentId: r.studentId,
            isAbsent: r.absent,
            marksObtained: r.marks === "" ? null : Number(r.marks),
          })),
        },
      });
      toast.success("Marks saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save.");
    }
  }
  useEffect(() => {
    const fn = () => void save();
    window.addEventListener("erp:save", fn);
    return () => window.removeEventListener("erp:save", fn);
  });
  const max = sheet.data?.exam.max_marks;
  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-muted">Maximum {max}. Enter moves down the list.</p>
        <Button onClick={() => void save()}>Save marks</Button>
      </div>
      {rows.map((r, i) => (
        <div key={r.studentId} className="grid grid-cols-[1fr_6rem_5rem] items-center gap-2 border-t border-line py-2 text-sm">
          <span>{r.fullName}</span>
          <input
            className={control}
            value={r.marks}
            disabled={r.absent}
            onChange={(e) => setRows((list) => list.map((row, idx) => idx === i ? { ...row, marks: e.target.value } : row))}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                const next = document.querySelectorAll<HTMLInputElement>("[data-mark]")[i + 1];
                next?.focus();
              }
            }}
            data-mark
          />
          <label className="flex items-center gap-1"><input type="checkbox" checked={r.absent} onChange={(e) => setRows((list) => list.map((row, idx) => idx === i ? { ...row, absent: e.target.checked } : row))} /> Ab</label>
        </div>
      ))}
    </Card>
  );
}
