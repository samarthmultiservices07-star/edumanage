import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { collectFee, listFees, listStudents, saveFeeStructure, studentDues } from "@/lib/erp/api";
import { institutionIdOf, useDesk } from "@/lib/erp/use-desk";
import { Button, Card, Empty, Field, control } from "@/components/kit";
import { SearchSelect } from "@/components/search-select";

export const Route = createFileRoute("/_app/fees")({ component: FeesPage });

function FeesPage() {
  const desk = useDesk();
  const id = institutionIdOf(desk.data);
  const qc = useQueryClient();
  const [tab, setTab] = useState<"structure" | "collect" | "receipts">("collect");
  const fees = useQuery({
    queryKey: ["fees", id],
    enabled: Boolean(id),
    queryFn: () => listFees({ data: { institutionId: id! } }),
  });
  if (!id) return <Empty title="No institution" body="Create the institution from the dashboard." />;
  return (
    <div className="space-y-4">
      <h1 className="font-display text-4xl">Fees</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Card><p className="text-sm text-muted">Due</p><p className="font-display text-3xl tabular-nums">₹{desk.data?.stats?.feesDue ?? 0}</p></Card>
        <Card><p className="text-sm text-muted">Collected today</p><p className="font-display text-3xl tabular-nums">₹{desk.data?.stats?.collectedToday ?? 0}</p></Card>
        <Card><p className="text-sm text-muted">Heads</p><p className="font-display text-3xl tabular-nums">{fees.data?.structures.length ?? 0}</p></Card>
      </div>
      <div className="flex gap-2">
        {(["collect", "structure", "receipts"] as const).map((key) => (
          <button key={key} type="button" onClick={() => setTab(key)} className={`h-11 rounded-lg px-3 text-sm font-semibold capitalize ${tab === key ? "bg-accent text-on-accent" : "bg-card"}`}>{key}</button>
        ))}
      </div>
      {tab === "structure" ? (
        <StructureForm
          institutionId={id}
          classes={desk.data?.structure?.classes ?? []}
          structures={(fees.data?.structures ?? []) as Array<Record<string, unknown>>}
          onSaved={() => qc.invalidateQueries({ queryKey: ["fees", id] })}
        />
      ) : null}
      {tab === "collect" ? <Collect institutionId={id} onSaved={() => { void qc.invalidateQueries({ queryKey: ["fees", id] }); void qc.invalidateQueries({ queryKey: ["desk"] }); }} /> : null}
      {tab === "receipts" ? (
        <Card>
          {(fees.data?.receipts ?? []).length === 0 ? <p className="text-sm text-muted">No receipts yet.</p> : (
            <ul className="space-y-2 text-sm">
              {(fees.data?.receipts ?? []).map((r) => (
                <li key={String(r.id)} className="flex justify-between border-b border-line py-2">
                  <span>{String(r.full_name)} · {String(r.fee_head)} · {String(r.pay_mode)}</span>
                  <span className="tabular-nums">₹{String(r.amount_paid)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : null}
    </div>
  );
}

function StructureForm({
  institutionId,
  classes,
  structures,
  onSaved,
}: {
  institutionId: string;
  classes: { id: string; class_name: string }[];
  structures: Array<Record<string, unknown>>;
  onSaved: () => Promise<void> | void;
}) {
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [feeHead, setFeeHead] = useState("Tuition");
  const [installmentNo, setInstallmentNo] = useState("1");
  const [dueDate, setDueDate] = useState("");
  const [amount, setAmount] = useState("");
  return (
    <Card>
      <ul className="mb-4 space-y-1 text-sm">
        {structures.map((s) => (
          <li key={String(s.id)}>{String(s.class_name)} · {String(s.fee_head)} #{String(s.installment_no)} · ₹{String(s.amount)}</li>
        ))}
      </ul>
      <form
        className="grid gap-3 md:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await saveFeeStructure({
              data: { institutionId, classId, feeHead, installmentNo: Number(installmentNo), dueDate, amount: Number(amount) },
            });
            toast.success("Fee head saved.");
            await onSaved();
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Could not save.");
          }
        }}
      >
        <Field label="Class">
          <SearchSelect
            value={classId}
            onChange={setClassId}
            options={classes.map((c) => ({ value: c.id, label: c.class_name }))}
            placeholder="Class"
          />
        </Field>
        <Field label="Fee head"><input className={control} value={feeHead} onChange={(e) => setFeeHead(e.target.value)} /></Field>
        <Field label="Instalment"><input className={control} value={installmentNo} onChange={(e) => setInstallmentNo(e.target.value)} /></Field>
        <Field label="Due date"><input className={control} type="date" required value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></Field>
        <Field label="Amount"><input className={control} required value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <div className="flex items-end"><Button type="submit">Save head</Button></div>
      </form>
    </Card>
  );
}

function Collect({ institutionId, onSaved }: { institutionId: string; onSaved: () => void }) {
  const students = useQuery({
    queryKey: ["students", institutionId],
    queryFn: () => listStudents({ data: { institutionId } }),
  });
  const [studentId, setStudentId] = useState("");
  const [feeStructureId, setFeeStructureId] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const [payMode, setPayMode] = useState<"Cash" | "UPI" | "Bank" | "Cheque">("Cash");
  const [refNo, setRefNo] = useState("");
  const chosen = studentId || String((students.data?.[0] as { id?: string } | undefined)?.id ?? "");
  const dues = useQuery({
    queryKey: ["dues", chosen],
    enabled: Boolean(chosen),
    queryFn: () => studentDues({ data: { institutionId, studentId: chosen } }),
  });
  const pending = (dues.data ?? []).filter((d) => Number(d.amount) - Number(d.paid) > 0);
  const head = feeStructureId || pending[0]?.id || "";
  const selected = pending.find((d) => d.id === head);
  const left = selected ? Number(selected.amount) - Number(selected.paid) : 0;
  return (
    <Card>
      <form
        className="grid gap-3 md:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            const res = await collectFee({
              data: { institutionId, studentId: chosen, feeStructureId: head, amountPaid: Number(amountPaid), payMode, refNo },
            });
            toast.success(`Receipt ${res.receiptId.slice(0, 8)} saved.`);
            setAmountPaid("");
            onSaved();
            await dues.refetch();
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Could not save.");
          }
        }}
      >
        <Field label="Student">
          <SearchSelect
            value={chosen}
            onChange={(value) => {
              setStudentId(value);
              setFeeStructureId("");
            }}
            options={(students.data ?? []).map((s) => ({
              value: String(s.id),
              label: `${String(s.full_name)} · ${String(s.gr_no)}`,
            }))}
            placeholder="Student"
          />
        </Field>
        <Field label="Pending instalment">
          <SearchSelect
            value={head}
            onChange={setFeeStructureId}
            options={pending.map((d) => ({
              value: d.id,
              label: `${d.fee_head} #${d.installment_no} · ₹${Number(d.amount) - Number(d.paid)}`,
            }))}
            placeholder="Instalment"
          />
        </Field>
        <Field label={`Amount (due ₹${left})`}><input className={control} value={amountPaid} onChange={(e) => setAmountPaid(e.target.value)} required /></Field>
        <Field label="Mode">
          <SearchSelect
            value={payMode}
            onChange={(value) => setPayMode(value as "Cash")}
            options={["Cash", "UPI", "Bank", "Cheque"].map((value) => ({ value, label: value }))}
          />
        </Field>
        <Field label="Reference"><input className={control} value={refNo} onChange={(e) => setRefNo(e.target.value)} /></Field>
        <div className="flex items-end"><Button type="submit">Save receipt</Button></div>
      </form>
    </Card>
  );
}
