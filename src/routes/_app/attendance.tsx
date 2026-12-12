import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { attendanceSheet, saveAttendance } from "@/lib/erp/api";
import { institutionIdOf, useDesk } from "@/lib/erp/use-desk";
import { Button, Card, Empty, control } from "@/components/kit";
import { SearchSelect } from "@/components/search-select";

export const Route = createFileRoute("/_app/attendance")({ component: AttendancePage });

function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

function AttendancePage() {
  const desk = useDesk();
  const id = institutionIdOf(desk.data);
  const divisions = desk.data?.structure?.divisions ?? [];
  const [divisionId, setDivisionId] = useState("");
  const [attDate, setAttDate] = useState(today);
  const [cursor, setCursor] = useState(0);
  const qc = useQueryClient();
  const activeDivision = divisionId || divisions[0]?.id || "";
  const sheet = useQuery({
    queryKey: ["attendance", id, activeDivision, attDate],
    enabled: Boolean(id && activeDivision),
    queryFn: () => attendanceSheet({ data: { institutionId: id!, divisionId: activeDivision, attDate } }),
  });
  const [rows, setRows] = useState<{ id: string; full_name: string; roll_no: number | null; status: string }[]>([]);
  useEffect(() => {
    if (sheet.data) setRows(sheet.data.map((r) => ({ id: r.id, full_name: r.full_name, roll_no: r.roll_no, status: r.status })));
  }, [sheet.data]);

  async function save() {
    if (!id) return;
    try {
      await saveAttendance({
        data: {
          institutionId: id,
          divisionId: activeDivision,
          attDate,
          rows: rows.map((r) => ({ studentId: r.id, status: r.status as "P" })),
        },
      });
      toast.success("Attendance saved.");
      await qc.invalidateQueries({ queryKey: ["desk"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save.");
    }
  }

  useEffect(() => {
    const onSave = () => void save();
    window.addEventListener("erp:save", onSave);
    return () => window.removeEventListener("erp:save", onSave);
  });

  if (!id) return <Empty title="No institution" body="Create the institution from the dashboard." />;

  function mark(status: "P" | "A" | "L") {
    setRows((list) => list.map((row, i) => (i === cursor ? { ...row, status } : row)));
  }

  return (
    <div className="space-y-4">
      <h1 className="font-display text-4xl">Attendance</h1>
      <div className="flex flex-wrap gap-2">
        <input className={control} type="date" value={attDate} onChange={(e) => setAttDate(e.target.value)} />
        <SearchSelect
          className="min-w-48"
          value={activeDivision}
          onChange={setDivisionId}
          options={divisions.map((d) => ({ value: d.id, label: `${d.class_name} ${d.division}` }))}
          placeholder="Division"
        />
        <Button onClick={() => void save()}>Save</Button>
      </div>
      <Card>
        <p className="mb-2 text-sm text-muted">Arrow keys move. P present, A absent, L leave. Everyone starts present.</p>
        <div
          tabIndex={0}
          className="outline-none"
          onKeyDown={(e) => {
            const k = e.key.toLowerCase();
            if (k === "arrowdown") { e.preventDefault(); setCursor((c) => Math.min(rows.length - 1, c + 1)); }
            if (k === "arrowup") { e.preventDefault(); setCursor((c) => Math.max(0, c - 1)); }
            if (k === "p" || k === "a" || k === "l") { e.preventDefault(); mark(k.toUpperCase() as "P"); }
          }}
        >
          {rows.length === 0 ? <p className="text-sm text-muted">No students in this division.</p> : rows.map((r, i) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setCursor(i)}
              className={`flex h-11 w-full items-center justify-between rounded-lg px-2 text-left text-sm ${i === cursor ? "bg-paper" : ""}`}
            >
              <span>{r.roll_no ?? "—"} {r.full_name}</span>
              <span className="font-semibold tabular-nums">{r.status}</span>
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}
