import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { addPerson, listPeople, savePermissions } from "@/lib/erp/api";
import { institutionIdOf, useDesk } from "@/lib/erp/use-desk";
import { Button, Card, Empty, Field, control } from "@/components/kit";
import { SearchSelect } from "@/components/search-select";

const MODULES = ["institution", "people", "admission", "students", "attendance", "exams", "fees"] as const;
const ROLES = ["principal", "teacher", "clerk", "accountant"] as const;

export const Route = createFileRoute("/_app/people")({ component: PeoplePage });

function PeoplePage() {
  const desk = useDesk();
  const id = institutionIdOf(desk.data);
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<(typeof ROLES)[number]>("teacher");
  const people = useQuery({
    queryKey: ["people", id],
    enabled: Boolean(id),
    queryFn: () => listPeople({ data: { institutionId: id! } }),
  });

  useEffect(() => {
    const openForm = () => setOpen(true);
    window.addEventListener("erp:new", openForm);
    return () => window.removeEventListener("erp:new", openForm);
  }, []);

  if (!id) return <Empty title="No institution" body="Create the institution from the dashboard." />;

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <h1 className="font-display text-4xl">People</h1>
        <Button onClick={() => setOpen(true)}>Add staff</Button>
      </div>
      <Card>
        <table className="w-full text-left text-sm">
          <thead className="text-muted"><tr><th className="py-2">Name</th><th>Mobile</th><th>Role</th><th>Sign-in</th></tr></thead>
          <tbody>
            {(people.data?.people ?? []).map((p) => (
              <tr key={String(p.id)} className="border-t border-line">
                <td className="py-2">{String(p.full_name)}</td>
                <td className="tabular-nums">{String(p.phone)}</td>
                <td>{String(p.role)}</td>
                <td>{p.user_id ? "Linked" : "Waiting for email"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {open ? (
        <PersonForm
          institutionId={id}
          onClose={() => setOpen(false)}
          onSaved={async () => {
            setOpen(false);
            await qc.invalidateQueries({ queryKey: ["people", id] });
          }}
        />
      ) : null}
      <Card>
        <div className="mb-3 flex flex-wrap gap-2">
          {ROLES.map((r) => (
            <button key={r} type="button" onClick={() => setRole(r)} className={`h-11 rounded-lg px-3 text-sm font-semibold capitalize ${role === r ? "bg-accent text-on-accent" : "bg-paper"}`}>
              {r}
            </button>
          ))}
        </div>
        <PermGrid
          role={role}
          rows={people.data?.permissions ?? []}
          onSave={async (grants) => {
            await savePermissions({ data: { institutionId: id, role, grants } });
            await qc.invalidateQueries({ queryKey: ["people", id] });
            await qc.invalidateQueries({ queryKey: ["desk"] });
            toast.success("Permissions saved.");
          }}
        />
      </Card>
    </div>
  );
}

function PersonForm({ institutionId, onClose, onSaved }: { institutionId: string; onClose: () => void; onSaved: () => Promise<void> }) {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("teacher");
  return (
    <form
      className="grid gap-3 rounded-card border border-line bg-card p-4 md:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await addPerson({ data: { institutionId, fullName, phone, email, role: role as "teacher" } });
          toast.success("Staff added. They sign in with that email.");
          await onSaved();
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Could not save.");
        }
      }}
    >
      <Field label="Full name"><input className={control} required value={fullName} onChange={(e) => setFullName(e.target.value)} /></Field>
      <Field label="Mobile"><input className={control} required value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
      <Field label="Email"><input className={control} type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
      <Field label="Role">
        <SearchSelect
          value={role}
          onChange={(value) => setRole(value as "teacher")}
          options={[
            { value: "principal", label: "Principal" },
            { value: "teacher", label: "Teacher" },
            { value: "clerk", label: "Clerk" },
            { value: "accountant", label: "Accountant" },
            { value: "admin", label: "Admin" },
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

function PermGrid({
  role,
  rows,
  onSave,
}: {
  role: string;
  rows: Array<Record<string, unknown>>;
  onSave: (grants: { module: (typeof MODULES)[number]; view: boolean; add: boolean; edit: boolean; delete: boolean }[]) => Promise<void>;
}) {
  const initial = () =>
    MODULES.map((module) => {
      const row = rows.find((r) => r.role === role && r.module === module);
      return {
        module,
        view: Boolean(row?.can_view),
        add: Boolean(row?.can_add),
        edit: Boolean(row?.can_edit),
        delete: Boolean(row?.can_delete),
      };
    });
  const [grants, setGrants] = useState(initial);
  useEffect(() => setGrants(initial()), [role, rows]);
  const flip = (module: string, key: "view" | "add" | "edit" | "delete") =>
    setGrants((g) => g.map((row) => (row.module === module ? { ...row, [key]: !row[key] } : row)));
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await onSave(grants);
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Could not save.");
        }
      }}
    >
      <table className="w-full text-left text-sm">
        <thead className="text-muted"><tr><th>Module</th><th>View</th><th>Add</th><th>Edit</th><th>Delete</th></tr></thead>
        <tbody>
          {grants.map((g) => (
            <tr key={g.module} className="border-t border-line">
              <td className="py-2 capitalize">{g.module}</td>
              {(["view", "add", "edit", "delete"] as const).map((key) => (
                <td key={key}>
                  <input type="checkbox" checked={g[key]} onChange={() => flip(g.module, key)} aria-label={`${g.module} ${key}`} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-3"><Button type="submit">Save {role}</Button></div>
    </form>
  );
}
