import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  CalendarCheck,
  ClipboardList,
  GraduationCap,
  IndianRupee,
  LayoutDashboard,
  Menu,
  Plus,
  Search,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { UserButton } from "@/lib/auth/gates";
import { getDesk } from "@/lib/erp/api";

const NAV = [
  { to: "/desk", label: "Dashboard", alt: "1", module: "", icon: LayoutDashboard },
  { to: "/institution", label: "Institution", alt: "2", module: "institution", icon: Building2 },
  { to: "/people", label: "People", alt: "3", module: "people", icon: Users },
  { to: "/admission", label: "Admission", alt: "4", module: "admission", icon: UserPlus },
  { to: "/students", label: "Students", alt: "5", module: "students", icon: GraduationCap },
  { to: "/attendance", label: "Attendance", alt: "6", module: "attendance", icon: CalendarCheck },
  { to: "/exams", label: "Exams", alt: "7", module: "exams", icon: ClipboardList },
  { to: "/fees", label: "Fees", alt: "8", module: "fees", icon: IndianRupee },
] as const;

export function Frame() {
  const qc = useQueryClient();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [q, setQ] = useState("");
  const [openNav, setOpenNav] = useState(false);
  const [palette, setPalette] = useState(false);
  const [help, setHelp] = useState(false);
  const desk = useQuery({
    queryKey: ["desk"],
    queryFn: () =>
      getDesk({
        data: {
          institutionId:
            typeof localStorage === "undefined"
              ? undefined
              : localStorage.getItem("edumanage.institution") || undefined,
        },
      }),
  });

  useEffect(() => {
    const id = desk.data?.active?.institution_id;
    if (!id) return;
    if (!localStorage.getItem("edumanage.institution")) {
      localStorage.setItem("edumanage.institution", id);
    }
  }, [desk.data?.active?.institution_id]);
  const perms = desk.data?.perms;
  const setup = Boolean(desk.data && !desk.data.active);
  const items = useMemo(
    () =>
      NAV.filter((item) => {
        if (!item.module) return true;
        if (!desk.data?.active) return false;
        return perms?.[item.module]?.view !== false;
      }).map((item) =>
        setup && item.to === "/desk" ? { ...item, to: "/onboard" as const, label: "Setup" } : item,
      ),
    [desk.data?.active, perms, setup],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        document.getElementById("global-search")?.focus();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((v) => !v);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        window.dispatchEvent(new Event("erp:save"));
      }
      if (e.key === "Escape") {
        setPalette(false);
        setHelp(false);
        setOpenNav(false);
        window.dispatchEvent(new Event("erp:cancel"));
      }
      if (e.altKey && e.key.toLowerCase() === "n") {
        e.preventDefault();
        window.dispatchEvent(new Event("erp:new"));
      }
      if (e.key === "F1") {
        e.preventDefault();
        setHelp(true);
      }
      if (e.altKey && /^[1-8]$/.test(e.key)) {
        const item = items.find((n) => n.alt === e.key);
        if (item) {
          e.preventDefault();
          window.location.assign(item.to);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [items]);

  const active = desk.data?.active;

  return (
    <div className="min-h-screen md:grid md:grid-cols-[15rem_1fr] xl:grid-cols-[15rem_1fr_16rem]">
      <aside className="hidden bg-nav text-paper md:flex md:flex-col">
        <NavBrand />
        <NavList items={items} path={path} onPick={() => setOpenNav(false)} />
      </aside>
      <div className="flex min-h-screen min-w-0 flex-col">
        <header className="flex items-center gap-2 border-b border-line bg-card px-3 py-2">
          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-lg text-ink md:hidden"
            onClick={() => setOpenNav(true)}
            aria-label="Open menu"
          >
            <Menu />
          </button>
          <p className="font-display text-lg text-ink md:hidden">EduManage</p>
          <label className="relative ml-auto hidden min-w-0 flex-1 md:block md:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-3 text-muted" size={16} />
            <input
              id="global-search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                window.dispatchEvent(new CustomEvent("erp:search", { detail: e.target.value }));
              }}
              placeholder="Search  (/)"
              className="h-11 w-full rounded-lg border border-line bg-paper pl-9 pr-3 text-sm"
            />
          </label>
          {desk.data && desk.data.memberships.length > 1 ? (
            <select
              className="h-11 max-w-40 rounded-lg border border-line bg-paper px-2 text-sm"
              value={active?.institution_id ?? ""}
              onChange={(e) => {
                localStorage.setItem("edumanage.institution", e.target.value);
                void qc.invalidateQueries({ queryKey: ["desk"] });
              }}
            >
              {desk.data.memberships.map((m) => (
                <option key={m.institution_id} value={m.institution_id}>
                  {m.institution_name}
                </option>
              ))}
            </select>
          ) : (
            <span className="hidden truncate text-sm text-muted lg:inline">
              {active?.institution_name ?? "No institution yet"}
            </span>
          )}
          {desk.isSuccess && !active ? (
            <Link
              to="/onboard"
              className="inline-flex h-11 items-center rounded-lg bg-accent px-3 text-sm font-semibold text-on-accent"
            >
              Finish setup
            </Link>
          ) : (
            <button
              type="button"
              className="inline-flex h-11 items-center gap-1 rounded-lg bg-accent px-3 text-sm font-semibold text-on-accent"
              onClick={() => window.dispatchEvent(new Event("erp:new"))}
            >
              <Plus size={16} /> New
            </button>
          )}
          <UserButton />
        </header>
        <main className="min-w-0 flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
      <aside className="hidden border-l border-line bg-card p-4 xl:block">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Today</p>
        <ul className="mt-3 space-y-3 text-sm">
          <li className="flex justify-between"><span>Students</span><b className="tabular-nums">{desk.data?.stats?.students ?? 0}</b></li>
          <li className="flex justify-between"><span>Present</span><b className="tabular-nums">{desk.data?.stats?.presentToday ?? 0}</b></li>
          <li className="flex justify-between"><span>Fees due</span><b className="tabular-nums">₹{desk.data?.stats?.feesDue ?? 0}</b></li>
          <li className="flex justify-between"><span>Admissions</span><b className="tabular-nums">{desk.data?.stats?.pendingAdmissions ?? 0}</b></li>
        </ul>
        <button type="button" className="mt-6 text-sm font-semibold text-accent" onClick={() => setHelp(true)}>
          Keyboard help (F1)
        </button>
      </aside>
      {openNav ? (
        <div className="fixed inset-0 z-30 bg-nav text-paper md:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <NavBrand />
            <button type="button" aria-label="Close menu" onClick={() => setOpenNav(false)}>
              <X />
            </button>
          </div>
          <NavList items={items} path={path} onPick={() => setOpenNav(false)} />
        </div>
      ) : null}
      {palette ? (
        <dialog open className="fixed inset-0 z-40 grid place-items-start bg-ink/40 p-4 pt-24">
          <div className="mx-auto w-full max-w-md rounded-card border border-line bg-card p-2">
            <p className="px-2 py-1 text-xs text-muted">Jump to a screen</p>
            {items.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setPalette(false)}
                className="flex items-center justify-between rounded-lg px-3 py-3 text-sm hover:bg-paper"
              >
                {item.label}
                <span className="text-muted">Alt+{item.alt}</span>
              </Link>
            ))}
          </div>
        </dialog>
      ) : null}
      {help ? (
        <dialog open className="fixed inset-0 z-40 grid place-items-center bg-ink/40 p-4">
          <div className="w-full max-w-md rounded-card border border-line bg-card p-5">
            <h2 className="font-display text-2xl">Shortcuts</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>/ search</li>
              <li>Ctrl+K jump to a screen</li>
              <li>Alt+N new record</li>
              <li>Ctrl+S save</li>
              <li>Esc close</li>
              <li>Alt+1…8 switch module</li>
              <li>On attendance: P present, A absent, L leave</li>
            </ul>
            <button type="button" className="mt-4 text-sm font-semibold text-accent" onClick={() => setHelp(false)}>
              Close
            </button>
          </div>
        </dialog>
      ) : null}
    </div>
  );
}

function NavBrand() {
  return (
    <div className="px-4 py-5">
      <p className="font-display text-2xl text-paper">EduManage</p>
      <p className="text-xs text-nav-muted">School desk</p>
    </div>
  );
}

function NavList({
  items,
  path,
  onPick,
}: {
  items: readonly {
    to: "/desk" | "/onboard" | "/institution" | "/people" | "/admission" | "/students" | "/attendance" | "/exams" | "/fees";
    label: string;
    alt: string;
    icon: (typeof NAV)[number]["icon"];
  }[];
  path: string;
  onPick: () => void;
}) {
  return (
    <nav className="flex flex-col gap-1 px-2">
      {items.map((item) => {
        const on = path === item.to;
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onPick}
            className={`flex h-11 items-center gap-2 rounded-lg px-3 text-sm ${on ? "bg-accent text-on-accent" : "text-nav-muted"}`}
          >
            <Icon size={18} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
