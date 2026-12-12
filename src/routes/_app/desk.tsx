import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { useDesk } from "@/lib/erp/use-desk";
import { Card } from "@/components/kit";

export const Route = createFileRoute("/_app/desk")({ component: Dashboard });

function Dashboard() {
  const desk = useDesk();
  if (desk.isPending) return <p className="text-muted">Loading the desk…</p>;
  if (!desk.data?.active) return <Navigate to="/onboard" />;

  const active = desk.data.active;
  const stats = desk.data.stats;
  const structure = desk.data.structure;
  const marked = stats?.markedToday ?? 0;
  const present = stats?.presentToday ?? 0;
  const students = stats?.students ?? 0;
  const year = structure?.years.find((y) => y.is_current)?.year_name;
  const today = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Kolkata",
  }).format(new Date());

  return (
    <div className="space-y-5">
      <header>
        <p className="text-sm text-muted">
          {today} · {active.role}
        </p>
        <h1 className="font-display text-4xl">{active.institution_name}</h1>
        <p className="mt-1 text-sm text-muted">
          {year ? `${year}` : "No year"}
          {structure?.classes.length ? ` · ${structure.classes.length} class${structure.classes.length === 1 ? "" : "es"}` : ""}
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Students" value={String(students)} />
        <Stat label="Today's attendance" value={marked ? `${present} present` : "Not marked"} />
        <Stat label="Fees still due" value={rupee(stats?.feesDue ?? 0)} />
        <Stat label="Collected today" value={rupee(stats?.collectedToday ?? 0)} />
      </div>

      {students === 0 ? (
        <Card>
          <p className="font-display text-2xl">The register is empty</p>
          <p className="mt-2 max-w-xl text-sm text-pretty text-muted">
            Add the first student, or take an admission. Attendance and fees attach to a student, so this is the next step.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to="/students" className="inline-flex h-11 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent">
              Add a student
            </Link>
            <Link to="/admission" className="inline-flex h-11 items-center text-sm font-semibold text-accent">
              Open admissions
            </Link>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-3 md:grid-cols-3">
        <Card>
          <p className="text-sm text-muted">Open admissions</p>
          <p className="mt-1 font-display text-3xl tabular-nums">{stats?.pendingAdmissions ?? 0}</p>
          <Link to="/admission" className="mt-3 inline-flex h-11 items-center text-sm font-semibold text-accent">
            Review
          </Link>
        </Card>
        <Card>
          <p className="text-sm text-muted">Mark attendance</p>
          <p className="mt-2 text-sm text-pretty text-muted">Everyone starts present. Press A, P or L, then Ctrl+S.</p>
          <Link to="/attendance" className="mt-3 inline-flex h-11 items-center text-sm font-semibold text-accent">
            Open register
          </Link>
        </Card>
        <Card>
          <p className="text-sm text-muted">Collect fees</p>
          <p className="mt-2 text-sm text-pretty text-muted">Find a student, take the pending instalment, keep the receipt number.</p>
          <Link to="/fees" className="mt-3 inline-flex h-11 items-center text-sm font-semibold text-accent">
            Open fees
          </Link>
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

function rupee(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}
