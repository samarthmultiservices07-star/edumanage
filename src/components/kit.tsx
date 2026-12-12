import type { ReactNode } from "react";

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium text-ink">{label}</span>
      {children}
    </label>
  );
}

export const control =
  "h-11 rounded-lg border border-line bg-card px-3 text-ink outline-none";

export function Button({
  children,
  tone = "primary",
  type = "button",
  onClick,
  disabled,
}: {
  children: ReactNode;
  tone?: "primary" | "ghost";
  type?: "button" | "submit";
  onClick?: () => void;
  disabled?: boolean;
}) {
  const look =
    tone === "primary"
      ? "bg-accent text-on-accent"
      : "border border-line bg-card text-ink";
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex h-11 items-center justify-center rounded-lg px-4 text-sm font-semibold disabled:opacity-50 ${look}`}
    >
      {children}
    </button>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-card border border-line bg-card p-4 ${className}`}>{children}</section>
  );
}

export function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-card border border-dashed border-line bg-card px-4 py-10 text-center">
      <p className="font-display text-xl text-ink">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-pretty text-muted">{body}</p>
    </div>
  );
}
